// mobile/src/types/user.ts
export interface User {
    id: string;
    email: string;
    nom: string;
    prenom: string;
    telephone?: string;
    roles: string[];
    isActive: boolean;
    createdAt?: string | null;
    lastLogin?: string | null;
    pinCode?: string;
    superviseur?: {
      id: string;
      nom: string;
      prenom: string;
    };
  }