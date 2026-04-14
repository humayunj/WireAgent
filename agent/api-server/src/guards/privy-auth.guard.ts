/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Request } from "express";
import { ENV } from "src/config/ENV";
import { PrivyClient, User } from "@privy-io/node";

const client = new PrivyClient({
  appId: ENV.PRIVY_APP_ID,
  appSecret: ENV.PRIVY_APP_SECRET,
});

interface AuthRequest extends Request {
  user: User;
}

@Injectable()
export class PrivyAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();

    const token =
      req.headers.authorization!.replace("Bearer ", "") ?? req.query.token;

    if (!token) {
      throw new UnauthorizedException("Missing auth token");
    }

    try {
      const user = await client.users().get({ id_token: token });
      (req as AuthRequest).user = user;
      return true;
    } catch {
      throw new UnauthorizedException("Invalid auth token");
    }
  }
}
