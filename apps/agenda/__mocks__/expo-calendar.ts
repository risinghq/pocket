import { jest } from '@jest/globals';

/**
 * Stands in for expo-calendar, whose native module jest-expo does not provide.
 * The person has not been asked yet and the phone holds nothing.
 */
type Native = jest.Mock<(...args: any[]) => Promise<any>>;

const unasked = { granted: false, canAskAgain: true };

export const EntityTypes = { EVENT: 'event' };
export const Availability = { FREE: 'free', BUSY: 'busy' };
export const AttendeeRole = { ORGANIZER: 'organizer' };
export const EventStatus = { CANCELED: 'canceled' };

export const getCalendarPermissions: Native = jest.fn(async () => unasked);
export const requestCalendarPermissions: Native = jest.fn(async () => unasked);
export const getCalendars: Native = jest.fn(async () => []);
export const listEvents: Native = jest.fn(async () => []);
export const ExpoCalendar = { get: jest.fn(async () => null) as Native };
export const ExpoCalendarEvent = { get: jest.fn(async () => null) as Native };
