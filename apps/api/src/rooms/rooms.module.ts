import { Module } from '@nestjs/common';
import { RoomsController } from './rooms.controller.js';
import { BookingsService } from './bookings.service.js';

@Module({ controllers: [RoomsController], providers: [BookingsService] })
export class RoomsModule {}
