import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { isValidPhone } from '../domain/phone';
import { LEAD_STATUSES, LeadStatus } from '../domain/pipeline';
import { LEAD_SOURCES, LeadSource } from '../domain/sources';

@ValidatorConstraint({ name: 'bangladeshiPhone', async: false })
class BangladeshiPhoneConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && isValidPhone(value);
  }

  defaultMessage(): string {
    return 'Enter a valid Bangladeshi mobile number, for example 01711000000.';
  }
}

/** Accepts any formatting of a Bangladeshi mobile number; the service normalises it. */
export function IsBangladeshiPhone(options?: ValidationOptions) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options,
      constraints: [],
      validator: BangladeshiPhoneConstraint,
    });
  };
}

@ValidatorConstraint({ name: 'leadStatus', async: false })
class LeadStatusConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && (LEAD_STATUSES as readonly string[]).includes(value);
  }

  defaultMessage(args: ValidationArguments): string {
    return `${args.property} must be one of ${LEAD_STATUSES.join(', ')}.`;
  }
}

export function IsLeadStatus(options?: ValidationOptions) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options,
      constraints: [],
      validator: LeadStatusConstraint,
    });
  };
}

@ValidatorConstraint({ name: 'leadSource', async: false })
class LeadSourceConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && (LEAD_SOURCES as readonly string[]).includes(value);
  }

  defaultMessage(args: ValidationArguments): string {
    return `${args.property} must be one of ${LEAD_SOURCES.join(', ')}.`;
  }
}

export function IsLeadSource(options?: ValidationOptions) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options,
      constraints: [],
      validator: LeadSourceConstraint,
    });
  };
}

export type { LeadStatus, LeadSource };
