import AuthForm from '@/components/AuthForm';
import { safePath } from '@/lib/redirect';

export const metadata = { title: 'Create account' };

export default async function Register(props) {
  const searchParams = await props.searchParams;
  return <AuthForm mode="register" next={safePath(searchParams?.next)} />;
}
