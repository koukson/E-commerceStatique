import { User } from '../types';

const USERS_STORAGE_KEY = 'users';

const defaultUsers: User[] = [
  {
    id: 'admin-1',
    name: 'Admin Demo',
    email: 'admin@demo.com',
    password: 'admin123',
    role: 'admin',
  },
];

export const getStoredUsers = (): User[] => {
  const savedUsers = localStorage.getItem(USERS_STORAGE_KEY);

  if (!savedUsers) {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(defaultUsers));
    return defaultUsers;
  }

  try {
    const parsedUsers = JSON.parse(savedUsers) as User[];
    return Array.isArray(parsedUsers) ? parsedUsers : defaultUsers;
  } catch {
    return defaultUsers;
  }
};

export const saveUsers = (users: User[]) => {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
};
