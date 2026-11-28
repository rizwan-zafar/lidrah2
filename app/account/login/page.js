import AuthForm from '@/components/AuthForm';
import { safePath } from '@/lib/redirect';

export const metadata = { title: 'Login' };

export default async function Login(props) {
  const searchParams = await props.searchParams;
  return <AuthForm mode="login" next={safePath(searchParams?.next)} />;
}
