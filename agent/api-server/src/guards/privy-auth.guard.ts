import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { PrivyClient } from "@privy-io/node";
import { Request } from "express";
import { ENV } from "src/config/ENV";

const client = new PrivyClient({
  appId: ENV.PRIVY_APP_ID,
  appSecret: ENV.PRIVY_APP_SECRET,
});

@Injectable()
export class PrivyAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();

    const token =
      req.headers.authorization?.replace("Bearer ", "") || req.query.token;

    if (!token || typeof token !== "string") {
      console.log("Missing auth token");
      throw new UnauthorizedException("Missing auth token");
    }

    try {
      const claims = await client.utils().auth().verifyAccessToken(token);
      (req as any).privyUserId = claims.user_id;
      return true;
    } catch (err) {
      console.error("Invalid auth token:", err);
      throw new UnauthorizedException("Invalid auth token");
    }
  }
}

export const PrivyUserId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const req = ctx.switchToHttp().getRequest<Request>();
    return (req as any).privyUserId;
  },
);
