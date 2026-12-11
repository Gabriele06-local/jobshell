import { handleJoin } from '../../_lib/waitlist.js';

export const onRequestPost = ({ request, env }) => handleJoin(request, env);
