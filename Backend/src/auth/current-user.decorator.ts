import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Usuário extraído do token JWT (ver JwtStrategy.validate). */
export interface AuthUser {
  userId: number;
  email: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user,
);
