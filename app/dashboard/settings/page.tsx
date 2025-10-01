'use client'

import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useI18n } from "@/contexts/i18n-context";
import { useRef, useState, useEffect } from "react";
import { updateUserName, updateUserPassword } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";


const profileSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
});

const passwordSchema = z.object({
    currentPassword: z.string().min(6, { message: "Current password is required." }),
    newPassword: z.string().min(6, { message: "New password must be at least 6 characters." }),
    confirmPassword: z.string().min(6, { message: "Please confirm your new password." })
}).refine(data => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match.",
    path: ["confirmPassword"],
});


export default function DashboardSettingsPage() {
    const { user, setUser } = useAuth();
    const { toast } = useToast();
    const { t } = useI18n();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);

    const profileForm = useForm<z.infer<typeof profileSchema>>({
        resolver: zodResolver(profileSchema),
        defaultValues: { name: user?.name || "" }
    });

    const passwordForm = useForm<z.infer<typeof passwordSchema>>({
        resolver: zodResolver(passwordSchema),
        defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" }
    });
    
    useEffect(() => {
        if(user) {
            profileForm.reset({ name: user.name });
        }
    }, [user, profileForm]);


    if (!user) return null;

    const handleUpdateProfile = async (values: z.infer<typeof profileSchema>) => {
        if (!user) return;
        try {
            const updatedUser = await updateUserName(user.id, values.name);
            setUser(updatedUser);
            toast({ title: t('dashboard.settings.profile.toast.updateSuccessTitle'), description: t('dashboard.settings.profile.toast.updateSuccessDescription') });
        } catch (error: any) {
             toast({ title: t('admin.common.error'), description: error.message, variant: "destructive" });
        }
    }

    const handleUpdatePassword = async (values: z.infer<typeof passwordSchema>) => {
        try {
            await updateUserPassword(values.newPassword);
            toast({ title: t('dashboard.settings.password.toast.updateSuccessTitle'), description: t('dashboard.settings.password.toast.updateSuccessDescription') });
            passwordForm.reset();
        } catch (error: any) {
            toast({ title: t('admin.common.error'), description: error.message, variant: "destructive" });
        }
    }
    
    const getInitials = (name: string) => {
        const names = name.split(' ');
        if (names.length > 1) {
          return `${names[0][0]}${names[names.length - 1][0]}`;
        }
        return names[0].substring(0, 2);
    };

    const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !user) return;

        setIsUploading(true);
        try {
            const fileExt = file.name.split('.').pop();
            const filePath = `${user.id}/${Date.now()}.${fileExt}`;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, file, { upsert: true });

            if (uploadError) {
                throw uploadError;
            }

            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);
            
            const newAvatarUrl = `${publicUrl}?t=${new Date().getTime()}`;

            // Update the user's avatar URL in the auth metadata and our public users table
            const { data: updatedAuthUser, error: userUpdateError } = await supabase.auth.updateUser({
                data: { avatar_url: newAvatarUrl }
            });

            if (userUpdateError) throw userUpdateError;

             const { data: updatedUser, error: dbError } = await supabase
                .from('users')
                .update({ avatar: newAvatarUrl })
                .eq('id', user.id)
                .select()
                .single();
            
            if(dbError) throw dbError;

            setUser(updatedUser);

            toast({ title: t('dashboard.settings.profile.toast.uploadSuccessTitle'), description: t('dashboard.settings.profile.toast.uploadSuccessDescription') });

        } catch (error: any) {
            toast({ title: t('dashboard.settings.profile.toast.uploadErrorTitle'), description: error.message || t('dashboard.settings.profile.toast.uploadErrorDescription'), variant: "destructive" });
        } finally {
            setIsUploading(false);
            if(fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };

    return (
        <div className="space-y-8 max-w-2xl mx-auto py-12 px-4">
            <h1 className="text-3xl font-bold">{t('dashboard.settings.title')}</h1>
            
            <Card>
                <CardHeader>
                    <CardTitle>{t('dashboard.settings.profile.title')}</CardTitle>
                    <CardDescription>{t('dashboard.settings.profile.description')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center gap-4">
                        <Avatar className="h-16 w-16">
                            <AvatarImage src={user.avatar} alt={user.name} />
                            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                        </Avatar>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleAvatarUpload}
                            accept="image/png, image/jpeg, image/gif"
                            className="hidden"
                        />
                        <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
                           {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                           {t('dashboard.settings.profile.uploadButton')}
                        </Button>
                    </div>
                     <Form {...profileForm}>
                        <form onSubmit={profileForm.handleSubmit(handleUpdateProfile)} className="space-y-4">
                            <FormField
                                control={profileForm.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <Label htmlFor="name">{t('dashboard.settings.profile.nameLabel')}</Label>
                                        <FormControl><Input id="name" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <div className="space-y-2">
                                <Label htmlFor="email">{t('dashboard.settings.profile.emailLabel')}</Label>
                                <Input id="email" defaultValue={user.email} disabled />
                            </div>
                            <Button type="submit" disabled={profileForm.formState.isSubmitting}>
                                {profileForm.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                                {t('dashboard.settings.profile.updateButton')}
                            </Button>
                        </form>
                    </Form>
                </CardContent>
            </Card>

            <Separator />

            <Card>
                <CardHeader>
                    <CardTitle>{t('dashboard.settings.password.title')}</CardTitle>
                    <CardDescription>{t('dashboard.settings.password.description')}</CardDescription>
                </CardHeader>
                <CardContent>
                     <Form {...passwordForm}>
                        <form onSubmit={passwordForm.handleSubmit(handleUpdatePassword)} className="space-y-4">
                             <FormField
                                control={passwordForm.control}
                                name="newPassword"
                                render={({ field }) => (
                                    <FormItem>
                                        <Label htmlFor="new-password">{t('dashboard.settings.password.newLabel')}</Label>
                                        <FormControl><Input id="new-password" type="password" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={passwordForm.control}
                                name="confirmPassword"
                                render={({ field }) => (
                                    <FormItem>
                                        <Label htmlFor="confirm-password">{t('dashboard.settings.password.confirmLabel')}</Label>
                                        <FormControl><Input id="confirm-password" type="password" {...field} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <Button type="submit" disabled={passwordForm.formState.isSubmitting}>
                                {passwordForm.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                                {t('dashboard.settings.password.updateButton')}
                            </Button>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </div>
    )
}
