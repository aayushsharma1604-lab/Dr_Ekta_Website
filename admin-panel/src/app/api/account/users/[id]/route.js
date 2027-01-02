import { proxy } from '@/lib/apiProxy';
export async function DELETE(req, { params }) { const { id } = await params; return proxy(req, `/api/admin/account/users/${id}`); }
