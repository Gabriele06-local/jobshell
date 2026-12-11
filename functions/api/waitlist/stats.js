import { handleStats } from '../../_lib/waitlist.js';

export const onRequestGet = ({ env }) => handleStats(env);
