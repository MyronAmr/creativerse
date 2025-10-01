'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { User, Mail, Lock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/contexts/i18n-context';
import { supabase } from '@/lib/supabase';
import './auth.css';

const loginSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.'}),
});

const signupSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.'}),
});

const forgotPasswordSchema = z.object({
    email: z.string().email({ message: 'Please enter a valid email address.' }),
});


type LoginValues = z.infer<typeof loginSchema>;
type SignupValues = z.infer<typeof signupSchema>;
type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;


export default function AuthPage() {
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>('login');

  const FormComponent = () => {
      switch (authMode) {
          case 'signup': return <SignupForm setAuthMode={setAuthMode} />;
          case 'forgot': return <ForgotPasswordForm setAuthMode={setAuthMode} />;
          default: return <LoginForm setAuthMode={setAuthMode} />;
      }
  }

  return (
    <div className="auth-page-container">
        <FormComponent />
    </div>
  );
}

function SocialLoginButtons() {
    const { toast } = useToast();
    const router = useRouter();
    const { t } = useI18n();

    const handleOAuthLogin = async (provider: 'google') => {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: provider,
        });

        if (error) {
            toast({
                title: "Authentication Error",
                description: `Failed to login with ${provider}: ${error.message}`,
                variant: 'destructive',
            });
        }
    };
    
    return (
        <>
            <p className="p line">{t('auth.orWith')}</p>
            <div className="flex-row">
                <button type="button" className="btn google" onClick={() => handleOAuthLogin('google')}>
                    <svg version="1.1" width="20" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlnsXlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 512 512" enableBackground="new 0 0 512 512" xmlSpace="preserve"><path fill="#FBBB00" d="m113.47,309.408L95.648,375.94l-65.139,1.378C11.042,341.211,0,299.9,0,256 c0-42.451,10.324-82.483,28.624-117.732h0.014l57.992,10.632l25.404,57.644c-5.317,15.501-8.215,32.141-8.215,49.456 C103.821,274.792,107.225,292.797,113.47,309.408z"></path><path fill="#518EF8" d="M507.527,208.176C510.467,223.662,512,239.655,512,256c0,18.328-1.927,36.206-5.598,53.451 c-12.462,58.683-45.025,109.925-90.134,146.187l-0.014-0.014l-73.044-3.727l-10.338-64.535 c29.932-17.554,53.324-45.025,65.646-77.911h-136.89V208.176h138.887L507.527,208.176L507.527,208.176z"></path><path fill="#28B446" d="M416.253,455.624l0.014,0.014C372.396,490.901,316.666,512,256,512 c-97.491,0-182.252-54.491-225.491-134.681l82.961-67.91c21.619,57.698,77.278,98.771,142.53,98.771 c28.047,0,54.323-7.582,76.87-20.818L416.253,455.624z"></path><path fill="#F14336" d="M419.404,58.936l-82.933,67.896c-23.335-14.586-50.919-23.012-80.471-23.012 c-66.729,0-123.429,42.957-143.965,102.724l-83.397-68.276h-0.014C71.23,56.123,157.06,0,256,0 C318.115,0,375.068,22.126,419.404,58.936z"></path></svg>Google
                </button>
            </div>
        </>
    );
}

function LoginForm({ setAuthMode }: { setAuthMode: (mode: 'signup' | 'forgot') => void }) {
  const router = useRouter();
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const { t } = useI18n();

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit: SubmitHandler<LoginValues> = async (data) => {
    setError(null);
    try {
        const user = await login(data.email, data.password);
        if (user) {
          if (user.role === 'admin' || user.role === 'owner') {
            router.push('/admin');
          } else {
            router.push('/');
          }
        } else {
          setError(t('auth.invalidCredentials'));
        }
    } catch (e: any) {
        setError(e.message || t('auth.unexpectedError'));
    }
  };
  
  return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="form-container">
                <h2 className="title">{t('auth.login.title')}</h2>
                <div className="flex-column">
                    <label>Email</label>
                    <FormField control={form.control} name="email" render={({ field }) => (
                        <FormItem className="inputForm"><Mail className="icon" /><FormControl><input type="email" placeholder={t('auth.emailPlaceholder')} {...field} className="input" /></FormControl><FormMessage /></FormItem>
                    )}/>
                </div>
                <div className="flex-column">
                    <label>{t('auth.passwordLabel')}</label>
                    <FormField control={form.control} name="password" render={({ field }) => (
                        <FormItem className="inputForm"><Lock className="icon" /><FormControl><input type="password" placeholder={t('auth.passwordPlaceholder')} {...field} className="input" /></FormControl><FormMessage /></FormItem>
                    )}/>
                </div>
                 <div className="flex-row">
                    <div />
                    <span className="span" onClick={() => setAuthMode('forgot')}>{t('auth.forgotPassword.link')}</span>
                </div>
                {error && <p className="text-sm font-medium text-destructive text-center my-4">{error}</p>}
                <button type="submit" className="button-submit">{t('auth.login.title')}</button>
                <p className="p">{t('auth.signup.prompt')}<span className="span" onClick={() => setAuthMode('signup')}>{t('auth.signup.title')}</span></p>
                <SocialLoginButtons />
            </form>
        </Form>
  );
}

function SignupForm({ setAuthMode }: { setAuthMode: (mode: 'login') => void }) {
  const router = useRouter();
  const { signup } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const { t } = useI18n();

  const form = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit: SubmitHandler<SignupValues> = async (data) => {
    setError(null);
    try {
        const user = await signup(data.name, data.email, data.password);
        if (user) {
          router.push('/');
        }
    } catch (e: any) {
         setError(e.message || t('auth.unexpectedError'));
    }
  };
  
  return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="form-container">
                <h2 className="title">{t('auth.signup.title')}</h2>
                 <div className="flex-column">
                    <label>{t('auth.nameLabel')}</label>
                    <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem className="inputForm"><User className="icon" /><FormControl><input placeholder={t('auth.namePlaceholder')} {...field} className="input" /></FormControl><FormMessage /></FormItem>
                    )}/>
                 </div>
                <div className="flex-column">
                    <label>Email</label>
                    <FormField control={form.control} name="email" render={({ field }) => (
                        <FormItem className="inputForm"><Mail className="icon" /><FormControl><input type="email" placeholder={t('auth.emailPlaceholder')} {...field} className="input" /></FormControl><FormMessage /></FormItem>
                    )}/>
                </div>
                <div className="flex-column">
                    <label>{t('auth.passwordLabel')}</label>
                    <FormField control={form.control} name="password" render={({ field }) => (
                        <FormItem className="inputForm"><Lock className="icon" /><FormControl><input type="password" placeholder={t('auth.passwordPlaceholder')} {...field} className="input" /></FormControl><FormMessage /></FormItem>
                    )}/>
                </div>
                {error && <p className="text-sm font-medium text-destructive text-center my-4">{error}</p>}
                <button type="submit" className="button-submit">{t('auth.signup.title')}</button>
                <p className="p">{t('auth.login.prompt')}<span className="span" onClick={() => setAuthMode('login')}>{t('auth.login.title')}</span></p>
                <SocialLoginButtons />
            </form>
        </Form>
  );
}

function ForgotPasswordForm({ setAuthMode }: { setAuthMode: (mode: 'login') => void }) {
  const { toast } = useToast();
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit: SubmitHandler<ForgotPasswordValues> = async (data) => {
    setIsLoading(true);
    setError(null);
    try {
        const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
            redirectTo: `${window.location.origin}/`,
        });

        if (error) {
            throw error;
        }

        toast({
            title: t('auth.forgotPassword.toastTitle'),
            description: t('auth.forgotPassword.toastDescription').replace('{email}', data.email),
        });
        setAuthMode('login');
        form.reset();
    } catch(e: any) {
        setError(e.message || t('auth.unexpectedError'));
    } finally {
        setIsLoading(false);
    }
  }

  return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="form-container">
                <h2 className="title">{t('auth.forgotPassword.title')}</h2>
                <div className="flex-column">
                    <label>Email</label>
                    <FormField control={form.control} name="email" render={({ field }) => (
                        <FormItem className="inputForm"><Mail className="icon" /><FormControl><input type="email" placeholder={t('auth.emailPlaceholder')} {...field} className="input" /></FormControl><FormMessage /></FormItem>
                    )}/>
                </div>
                <p className="text-xs text-center text-muted-foreground my-4">{t('auth.forgotPassword.description')}</p>
                {error && <p className="text-sm font-medium text-destructive text-center">{error}</p>}
                <button type="submit" className="button-submit" disabled={isLoading}>{t('auth.forgotPassword.submitButton')}</button>
                <p className="p">{t('auth.forgotPassword.backPrompt')}<span className="span" onClick={() => setAuthMode('login')}>{t('auth.login.title')}</span></p>
            </form>
        </Form>
  );
}

