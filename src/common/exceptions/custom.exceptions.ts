import { HttpException, HttpStatus } from '@nestjs/common';

export class ResourceNotFoundException extends HttpException {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, HttpStatus.NOT_FOUND);
  }
}

export class UnauthorizedException extends HttpException {
  constructor(message: string = 'Unauthorized access') {
    super(message, HttpStatus.UNAUTHORIZED);
  }
}

export class BusinessLogicException extends HttpException {
  constructor(message: string) {
    super(message, HttpStatus.BAD_REQUEST);
  }
}

export class OtpInvalidException extends HttpException {
  constructor() {
    super('Invalid OTP code', HttpStatus.BAD_REQUEST);
  }
}

export class OtpExpiredException extends HttpException {
  constructor() {
    super('OTP has expired. Please request a new one', HttpStatus.BAD_REQUEST);
  }
}
