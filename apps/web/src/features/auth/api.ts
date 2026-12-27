import { api, ApiError } from '@/lib/api';
import { clearTabSchoolContext, initTabSchoolContext } from '@/lib/school-context';

import type { ChangePasswordInput, LoginInput, LoginResult, Me } from './types';

export async function fetchMe(): Promise<Me | null> {
  try {
    const me = await api.get<Me>('/me');
    if (me?.school?.id) {
      initTabSchoolContext(me.school.id, me.school.name);
    }
    return me;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearTabSchoolContext();
      return null;
    }
    throw error;
  }
}

export const login = async (input: LoginInput) => {
  clearTabSchoolContext();
  return api.post<LoginResult>('/auth/login', input);
};

export const logout = async () => {
  clearTabSchoolContext();
  return api.post<void>('/auth/logout');
};

export const changePassword = (input: ChangePasswordInput) =>
  api.post<void>('/auth/change-password', input);
