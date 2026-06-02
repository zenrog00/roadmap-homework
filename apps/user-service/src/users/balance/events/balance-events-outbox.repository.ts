import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { BalanceEventsOutbox } from './entities';

// empty child class for future extension
// and for matching project codestyle
@Injectable()
export class BalanceEventsOutboxRepository extends Repository<BalanceEventsOutbox> {
  constructor(private readonly dataSource: DataSource) {
    super(BalanceEventsOutbox, dataSource.createEntityManager());
  }
}
