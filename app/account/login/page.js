import AuthForm from '@/components/AuthForm';

export const metadata = { title: 'Login' };

export default async function Login(props) {
  const searchParams = await props.searchParams;
  return <AuthForm mode="login" next={searchParams?.next || '/account'} />;
}
