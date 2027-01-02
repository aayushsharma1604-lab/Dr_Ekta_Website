import { proxy } from '@/lib/apiProxy';

export async function PUT(req) { return proxy(req, '/api/admin/account/password'); }
