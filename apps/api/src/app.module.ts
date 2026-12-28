import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
// Phase 2: move auth/plans/workouts/food modules here from apps/web/src/server
// when the API moves to dedicated hosting (Render/Railway/VPS).
@Module({ controllers: [AppController] })
export class AppModule {}
