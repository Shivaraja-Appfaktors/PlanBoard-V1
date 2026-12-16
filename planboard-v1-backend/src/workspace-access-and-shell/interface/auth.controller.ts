import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { Request, Response } from 'express';
import type { JwtPayload } from 'jsonwebtoken';
import { Public } from '../../auth/public.decorator';
import { WorkspaceAccessApplicationService } from '../application/workspace-access.application-service';

class SignInDto {
  @IsEmail({}, { message: 'emailFormatValid' })
  @IsNotEmpty({ message: 'emailRequired' })
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'passwordRequired' })
  password: string;
}

@Controller()
export class AuthController {
  constructor(private readonly svc: WorkspaceAccessApplicationService) {}

  @Public()
  @Post('sign-in')
  @HttpCode(HttpStatus.OK)
  async signIn(
    @Body() dto: SignInDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.svc.signIn(dto.email, dto.password);
    const secure = process.env.NODE_ENV === 'production';
    res.cookie('session', result.token, {
      httpOnly: true,
      secure,
      sameSite: 'strict',
      maxAge: parseInt(process.env.JWT_ACCESS_TTL_SECONDS ?? '3600', 10) * 1000,
    });
    return {
      token: result.token,
      userId: result.userId,
      workspaceId: result.workspaceId,
      role: result.role,
      displayName: result.displayName,
    };
  }

  @Post('sign-out')
  @HttpCode(HttpStatus.NO_CONTENT)
  async signOut(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawToken: string | undefined = (req as any)['_rawToken'];
    const payload: JwtPayload | undefined = (req as any)['user'];
    if (rawToken && payload) {
      await this.svc.signOut(rawToken, payload);
    }
    res.clearCookie('session');
  }

  @Get('me')
  getMe(@Req() req: Request) {
    const payload: JwtPayload = (req as any)['user'];
    return this.svc.getCurrentUserContext(payload);
  }
}
