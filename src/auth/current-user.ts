export type AuthUser = {
  id: number;
  nombre: string;
  email: string;
  rol: string;
  sid: string;
};

export type PublicUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export function toPublicUser(user: {
  id: number;
  nombre: string;
  email: string;
  rol: string;
}): PublicUser {
  return {
    id: user.id,
    name: user.nombre,
    email: user.email,
    role: user.rol,
  };
}
