/**
 * Sample content for the screens. Everything visible in the reference image is
 * copied as drawn, including its typos and figures that do not add up.
 * Entries marked "invented" fill states the image does not show.
 */
import type { ArtName } from './components/art';

export type Period = 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly';
export const PERIODS: Period[] = ['Weekly', 'Monthly', 'Quarterly', 'Yearly'];

export type Mode = 'Net Worth' | 'Spending';
export const MODES: Mode[] = ['Net Worth', 'Spending'];

export interface Account {
  name: string;
  art: ArtName;
  amount: number;
  trend?: string;
  action: string;
  pinned?: boolean;
  shared?: boolean;
}

export const accounts: Account[] = [
  { name: 'Investment', art: 'invest', amount: 10242, trend: '+12%', action: 'Topup', pinned: true },
  { name: 'Married Savings', art: 'flower', amount: 3520, action: 'Add Money', shared: true },
  { name: 'Emergency Funds', art: 'siren', amount: 3520, action: 'Add Money' },
];

export interface BudgetSlice {
  name: string;
  amount: number;
  /** Text printed on the ring, where the slice is long enough to hold it. */
  ringLabel?: string;
  /** Slice edges in degrees, clockwise from the top, measured from the image. */
  from: number;
  to: number;
  dot: string;
  gradient: [string, string];
}

export const monthlyBudget = 10000;
export const budget: BudgetSlice[] = [
  { name: 'Shopping', amount: 3320, ringLabel: '$4,320', from: 0, to: 155, dot: '#692c70', gradient: ['#5b2966', '#6d3173'] },
  { name: 'Health', amount: 2300, ringLabel: '$2,300', from: 155, to: 242, dot: '#925b89', gradient: ['#98508f', '#8a568f'] },
  { name: 'Invest', amount: 2000, ringLabel: '$2,000', from: 242, to: 303.5, dot: '#9d809a', gradient: ['#a280a1', '#a98aa8'] },
  { name: 'Tax', amount: 1600, from: 303.5, to: 333.5, dot: '#cfcccf', gradient: ['#cdc2ce', '#d3cad4'] },
  { name: 'Charity', amount: 1400, from: 333.5, to: 360, dot: '#eeeeee', gradient: ['#e9e2ea', '#efe9ef'] },
];

export type Brand = 'apple' | 'spotify' | 'mcdonalds' | 'grab' | 'instagram';

export interface Transaction {
  title: string;
  detail: string;
  amount: string;
  brand: Brand;
}

const apple: Transaction = { title: 'Apple service subscription', detail: 'App Store, Tinder, and 2+', amount: '- $30.00-', brand: 'apple' };
const spotify: Transaction = { title: 'Spotify Family Plan', detail: 'Spotify Monthly Subscrption', amount: '- $12.00-', brand: 'spotify' };
const lunch: Transaction = { title: 'Have a lunch with Mike', detail: 'Bigmac, Chicken Wings', amount: '- $30.00-', brand: 'mcdonalds' };
const bebek: Transaction = { title: 'Nasi Bebek Guling', detail: 'Bebek Guling Surabaya', amount: '- $5.00-', brand: 'grab' };
const ads: Transaction = { title: 'Instagram Ads', detail: 'Story Promotion', amount: '- $124.00-', brand: 'instagram' };

export const activity: Transaction[] = [apple, lunch, lunch, spotify, bebek];

export const transactions: Record<Period, Transaction[]> = {
  Monthly: [apple, spotify, lunch, bebek, ads, lunch],
  // Invented orderings, so that switching the period visibly changes the list.
  Weekly: [lunch, bebek, spotify],
  Quarterly: [ads, apple, lunch, spotify, bebek, ads],
  Yearly: [ads, spotify, apple, bebek, lunch, ads, apple],
};

export interface GaugeReading {
  limit: number;
  value: number;
  /** Needle position from 0 to 1. */
  fill: number;
}

const reading = (limit: number, value: number): GaugeReading => ({ limit, value, fill: value / limit });

export const gauge: Record<Mode, Record<Period, GaugeReading>> = {
  Spending: {
    // The image draws the needle at 61%, although 3420 of 5000 is 68%.
    Monthly: { limit: 5000, value: 3420, fill: 0.614 },
    // Invented
    Weekly: reading(1250, 480),
    Quarterly: reading(15000, 11850),
    Yearly: reading(60000, 31200),
  },
  // Invented
  'Net Worth': {
    Weekly: reading(18000, 13400),
    Monthly: reading(20000, 17282),
    Quarterly: reading(25000, 17282),
    Yearly: reading(50000, 17282),
  },
};

export interface Goal {
  name: string;
  art: ArtName;
  amount: string;
  trend?: string;
  tag?: string;
  /** Bar length from 0 to 1, measured from the image. */
  fill: number;
  start: string;
  end: string;
  divider?: boolean;
}

export const goals: Goal[] = [
  { name: 'Investment', art: 'invest', amount: '$10,242', trend: '+12%', fill: 0.475, start: '$10,242.00-', end: '$50,000.-' },
  { name: 'Emergency Funds', art: 'siren', amount: '$3,520.00-', fill: 0.72, start: '$3,520.00-', end: '$5,000.-', divider: true },
  { name: 'Married Savings', art: 'flower', amount: '$3,520.00-', tag: 'Joint savings', fill: 0.283, start: '$3,520.00-', end: '$12,000.-', divider: true },
];

export interface Budget {
  name: string;
  art: ArtName;
  amount: string;
  left: string;
  fill: number;
  end: string;
  divider?: boolean;
}

export const budgets: Budget[] = [
  { name: 'Monthly Coffee', art: 'coffee', amount: '$100.00-', left: '$40 left', fill: 0.577, end: '$100,00.-', divider: true },
  { name: 'Vehicle Fuel', art: 'fuel', amount: '$300.00-', left: '$170 left', fill: 0.458, end: '$300.-' },
];
