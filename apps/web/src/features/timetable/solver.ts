import type {
  OptimizationMode,
  TimetableLesson,
  TimetablePlan,
  TimetableSlot,
} from './types';
import {
  detectConflicts,
  expandLessonCards,
  getEffectiveCampusId,
  slotKey,
  weekChannels,
  type SolveResult,
  type TimetableCard,
} from './solver-diagnostics';

export {
  detectConflicts,
  diagnoseTimetable,
  expandLessonCards,
  slotKey,
  type ConflictItem,
  type DiagnosticReport,
  type SolveResult,
  type TimetableCard,
} from './solver-diagnostics';


/**
 * Multi-attempt randomized MCV heuristic timetable solver.
 * Runs in milliseconds in the browser without taxing VPS CPU.
 */
export function solveTimetable(
  plan: TimetablePlan,
  options: {
    mode: OptimizationMode;
    preserveLocked: boolean;
    existingSlots: TimetableSlot[];
  },
): SolveResult {
  const t0 = performance.now();
  const attempts =
    options.mode === 'max' ? 90 : options.mode === 'balanced' ? 40 : 15;
  const days = plan.daysConfigJson || [];
  const rules = plan.rulesJson;
  const breakSet = new Set(plan.breakAfterPeriods || []);
  const schoolBlockSet = new Set(
    (plan.schoolBlocksJson || []).map((b) => `${b.day}:${b.period}`),
  );
  const roomCampusMap = new Map(plan.rooms.map((r) => [r.id, r.campusId]));
  const allCards = expandLessonCards(plan.lessons);

  const lockedMap = new Map<string, TimetableSlot>();
  if (options.preserveLocked) {
    for (const s of options.existingSlots) {
      if (s.locked) {
        lockedMap.set(slotKey(s.lessonId, s.cardIndex), s);
      }
    }
  }

  // Precompute time-off sets per teacher
  const teacherTimeOffMap = new Map<string, Set<string>>();
  for (const [tid, list] of Object.entries(plan.teacherTimeOffJson || {})) {
    teacherTimeOffMap.set(
      tid,
      new Set((list || []).map((x) => `${x.day}:${x.period}`)),
    );
  }

  // Precompute degree/difficulty for MCV ordering
  const teacherLoadMap = new Map<string, number>();
  for (const l of plan.lessons) {
    teacherLoadMap.set(
      l.teacherId,
      (teacherLoadMap.get(l.teacherId) ?? 0) + l.count * l.length,
    );
  }

  let bestSlots: TimetableSlot[] = [];
  let bestPlaced = -1;
  let bestPenalty = Number.POSITIVE_INFINITY;

  for (let attempt = 0; attempt < attempts; attempt++) {
    const placed: TimetableSlot[] = [];
    const teacherBusy = new Set<string>(); // teacherId:day:p
    const roomBusy = new Set<string>(); // roomId:day:p
    // classBusy: classId:day:p -> Set<movingGroup | '__solo__'>
    const classBusy = new Map<string, Set<string>>();
    // movingGroupAnchor: movingGroup:classId:cardIndex -> { day, startPeriod }
    const movingAnchor = new Map<string, { day: number; startPeriod: number }>();
    const classSubjectDays = new Map<string, Set<number>>(); // classId:subjectId -> days
    const teacherDayJp = new Map<string, number>(); // teacherId:day -> jp count
    const teacherDaysUsed = new Map<string, Set<number>>(); // teacherId -> days
    const teacherDayCampuses = new Map<string, { start: number; end: number; campus: string }[]>();

    const placeSlot = (slot: TimetableSlot, lesson: TimetableLesson) => {
      placed.push(slot);
      const effRoom = slot.roomId || lesson.roomId;
      const effCampus = getEffectiveCampusId(lesson, plan, roomCampusMap);
      const channels = weekChannels(lesson.weekType);

      for (let off = 0; off < slot.length; off++) {
        const p = slot.startPeriod + off;
        for (const ch of channels) {
          teacherBusy.add(`${lesson.teacherId}:${ch}:${slot.day}:${p}`);
          if (effRoom) roomBusy.add(`${effRoom}:${ch}:${slot.day}:${p}`);
          for (const cid of lesson.classroomIds) {
            const ck = `${cid}:${ch}:${slot.day}:${p}`;
            const set = classBusy.get(ck) ?? new Set<string>();
            set.add(lesson.movingGroup ? `mg:${lesson.movingGroup}` : `solo:${lesson.id}`);
            classBusy.set(ck, set);
          }
        }
      }

      if (lesson.movingGroup) {
        for (const cid of lesson.classroomIds) {
          const mk = `${lesson.movingGroup}:${lesson.weekType ?? 'ALL'}:${cid}:${slot.cardIndex}`;
          if (!movingAnchor.has(mk)) {
            movingAnchor.set(mk, { day: slot.day, startPeriod: slot.startPeriod });
          }
        }
      }

      for (const cid of lesson.classroomIds) {
        for (const ch of channels) {
          const csk = `${cid}:${ch}:${lesson.subjectId}`;
          const set = classSubjectDays.get(csk) ?? new Set<number>();
          set.add(slot.day);
          classSubjectDays.set(csk, set);
        }
      }

      for (const ch of channels) {
        const tdk = `${lesson.teacherId}:${ch}:${slot.day}`;
        teacherDayJp.set(tdk, (teacherDayJp.get(tdk) ?? 0) + slot.length);
        if (effCampus) {
          const arr = teacherDayCampuses.get(tdk) ?? [];
          arr.push({
            start: slot.startPeriod,
            end: slot.startPeriod + slot.length - 1,
            campus: effCampus,
          });
          teacherDayCampuses.set(tdk, arr);
        }
      }
      const tdSet = teacherDaysUsed.get(lesson.teacherId) ?? new Set<number>();
      tdSet.add(slot.day);
      teacherDaysUsed.set(lesson.teacherId, tdSet);
    };

    const canPlaceHard = (
      lesson: TimetableLesson,
      day: number,
      startPeriod: number,
      dayMaxPeriods: number,
    ): boolean => {
      if (startPeriod < 1 || startPeriod + lesson.length - 1 > dayMaxPeriods) {
        return false;
      }

      if (rules.preventBreakSplit && lesson.length > 1) {
        for (let p = startPeriod; p < startPeriod + lesson.length - 1; p++) {
          if (breakSet.has(p)) return false;
        }
      }

      const timeOff = teacherTimeOffMap.get(lesson.teacherId);
      const effRoom = lesson.roomId;
      const channels = weekChannels(lesson.weekType);

      for (let off = 0; off < lesson.length; off++) {
        const p = startPeriod + off;
        const dpKey = `${day}:${p}`;
        if (schoolBlockSet.has(dpKey)) return false;
        if (rules.respectTeacherTimeOff && timeOff?.has(dpKey)) return false;

        for (const ch of channels) {
          if (
            rules.preventTeacherConflict &&
            teacherBusy.has(`${lesson.teacherId}:${ch}:${dpKey}`)
          ) {
            return false;
          }
          if (
            rules.preventRoomConflict &&
            effRoom &&
            roomBusy.has(`${effRoom}:${ch}:${dpKey}`)
          ) {
            return false;
          }

          for (const cid of lesson.classroomIds) {
            const existing = classBusy.get(`${cid}:${ch}:${dpKey}`);
            if (existing && existing.size > 0) {
              if (!lesson.movingGroup) return false;
              const mgTag = `mg:${lesson.movingGroup}`;
              for (const tag of existing) {
                if (tag !== mgTag) return false;
              }
            }
          }
        }
      }
      return true;
    };

    const scoreCandidate = (
      lesson: TimetableLesson,
      cardIndex: number,
      day: number,
      startPeriod: number,
    ): number => {
      let penalty = Math.random() * 0.8; // slight jitter across attempts
      const channels = weekChannels(lesson.weekType);

      // Strong bonus if matching an existing moving-class sibling slot!
      if (lesson.movingGroup) {
        for (const cid of lesson.classroomIds) {
          const anchor = movingAnchor.get(
            `${lesson.movingGroup}:${lesson.weekType ?? 'ALL'}:${cid}:${cardIndex}`,
          );
          if (anchor) {
            if (anchor.day === day && anchor.startPeriod === startPeriod) {
              penalty -= 50; // huge bonus to synchronize moving class!
            } else {
              penalty += 25;
            }
          }
        }
      }

      // Same subject on same day
      if (rules.preventSameSubjectSameDay) {
        for (const cid of lesson.classroomIds) {
          if (
            channels.some((ch) =>
              classSubjectDays.get(`${cid}:${ch}:${lesson.subjectId}`)?.has(day),
            )
          ) {
            penalty += 18;
          }
        }
      }

      // Teacher max JP / day
      if (rules.respectTeacherMaxPeriods) {
        const maxJp =
          plan.teacherMaxPeriodsJson?.[lesson.teacherId] ??
          rules.maxPeriodsPerTeacherDay ??
          7;
        const cur = Math.max(
          ...channels.map(
            (ch) => teacherDayJp.get(`${lesson.teacherId}:${ch}:${day}`) ?? 0,
          ),
        );
        if (cur + lesson.length > maxJp) {
          penalty += 22 * (cur + lesson.length - maxJp);
        }
      }

      // Teacher 1 free day per week
      if (rules.requireOneFreeDayPerWeek && days.length > 1) {
        const used = teacherDaysUsed.get(lesson.teacherId);
        const minFree = rules.minFreeDaysPerWeek ?? 1;
        if (used && !used.has(day) && used.size + 1 > days.length - minFree) {
          penalty += 16;
        }
      }

      // Campus moves & gap on campus move
      const effCampus = getEffectiveCampusId(lesson, plan, roomCampusMap);
      if (effCampus && (rules.limitCampusMoves || rules.requireGapOnCampusMove)) {
        const existing =
          teacherDayCampuses.get(`${lesson.teacherId}:${channels[0]}:${day}`) ?? [];
        if (existing.length > 0) {
          const combined = [
            ...existing,
            {
              start: startPeriod,
              end: startPeriod + lesson.length - 1,
              campus: effCampus,
            },
          ].sort((a, b) => a.start - b.start);

          let moves = 0;
          for (let i = 1; i < combined.length; i++) {
            if (combined[i].campus !== combined[i - 1].campus) {
              moves += 1;
              if (
                rules.requireGapOnCampusMove &&
                combined[i].start - combined[i - 1].end <= 1
              ) {
                penalty += 24;
              }
            }
          }
          if (rules.limitCampusMoves && moves > (rules.maxCampusMovesPerDay ?? 1)) {
            penalty += 20 * moves;
          }
        }
      }

      // Slight preference to fill earlier periods cleanly without huge gaps
      penalty += startPeriod * 0.15;
      return penalty;
    };

    // 1. Place locked slots & fixed-time (Mapel Blok) cards first
    const remaining: TimetableCard[] = [];
    for (const card of allCards) {
      const k = slotKey(card.lessonId, card.cardIndex);
      const locked = lockedMap.get(k);
      if (locked) {
        placeSlot({ ...locked, locked: true }, card.lesson);
        continue;
      }
      if (
        card.cardIndex === 0 &&
        card.lesson.fixedDay !== null &&
        card.lesson.fixedPeriod !== null
      ) {
        placeSlot(
          {
            lessonId: card.lessonId,
            cardIndex: card.cardIndex,
            day: card.lesson.fixedDay,
            startPeriod: card.lesson.fixedPeriod,
            length: card.lesson.length,
            roomId: card.lesson.roomId,
            locked: true,
          },
          card.lesson,
        );
        continue;
      }
      remaining.push(card);
    }

    // 2. Sort remaining cards by MCV difficulty (moving-group, merged class, length, teacher load, room) + jitter
    remaining.sort((a, b) => {
      const score = (c: TimetableCard) =>
        (c.lesson.movingGroup ? 40 : 0) +
        (c.lesson.classroomIds.length > 1 ? 30 : 0) +
        c.lesson.length * 10 +
        (c.lesson.roomId ? 12 : 0) +
        (teacherLoadMap.get(c.lesson.teacherId) ?? 0) * 0.5 +
        (teacherTimeOffMap.get(c.lesson.teacherId)?.size ?? 0) * 1.5;
      return score(b) - score(a) + (Math.random() - 0.5) * 8;
    });

    // 3. Greedy placement with soft-constraint scoring
    let attemptPenalty = 0;
    for (const card of remaining) {
      let bestChoice: { day: number; startPeriod: number; score: number } | null = null;

      for (const d of days) {
        for (let p = 1; p <= d.periods - card.lesson.length + 1; p++) {
          if (!canPlaceHard(card.lesson, d.day, p, d.periods)) continue;
          const sc = scoreCandidate(card.lesson, card.cardIndex, d.day, p);
          if (!bestChoice || sc < bestChoice.score) {
            bestChoice = { day: d.day, startPeriod: p, score: sc };
          }
        }
      }

      if (bestChoice) {
        attemptPenalty += Math.max(0, bestChoice.score);
        placeSlot(
          {
            lessonId: card.lessonId,
            cardIndex: card.cardIndex,
            day: bestChoice.day,
            startPeriod: bestChoice.startPeriod,
            length: card.lesson.length,
            roomId: card.lesson.roomId,
            locked: false,
          },
          card.lesson,
        );
      }
    }

    if (
      placed.length > bestPlaced ||
      (placed.length === bestPlaced && attemptPenalty < bestPenalty)
    ) {
      bestPlaced = placed.length;
      bestPenalty = attemptPenalty;
      bestSlots = placed;
      if (bestPlaced === allCards.length && bestPenalty < 1.5) {
        break; // near-perfect solution found early
      }
    }
  }

  const finalCheck = detectConflicts(plan, bestSlots);
  return {
    slots: bestSlots,
    placedCount: bestSlots.length,
    totalCards: allCards.length,
    hardConflicts: finalCheck.hard.length,
    softPenalty: Math.round(bestPenalty * 10) / 10,
    campusMoves: finalCheck.campusMoves,
    attemptsRun: attempts,
    elapsedMs: Math.round(performance.now() - t0),
  };
}
