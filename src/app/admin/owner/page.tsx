

'use client';

import { useState, useEffect } from 'react';
import { getUsers, updateUserRole, listPaymentScreenshots, deletePaymentScreenshots, getAuditLogs, updateUserAnalyticsAccess } from '@/lib/api';
import { useAuth } from '@/contexts/auth-context';
import type { User, AuditLog } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Switch } from '@/components/ui/switch';
import { Shield, Trash2, Loader2, HardDrive, History } from 'lucide-react';
import { useI18n } from '@/contexts/i18n-context';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Separator } from '@/components/ui/separator';
import { formatDistanceToNow } from 'date-fns';


function AuditLogCard() {
    const { t } = useI18n();
    const { toast } = useToast();
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchLogs = async () => {
        setIsLoading(true);
        try {
            const logData = await getAuditLogs();
            setLogs(logData);
        } catch (e) {
            toast({ title: t('admin.common.error'), description: t('admin.owner.auditLog.toast.fetchError'), variant: 'destructive'});
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        fetchLogs();
    }, []);

    const formatLogAction = (action: string) => {
        return action.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('admin.owner.auditLog.title')}</CardTitle>
                <CardDescription>{t('admin.owner.auditLog.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('admin.owner.auditLog.table.user')}</TableHead>
                            <TableHead>{t('admin.owner.auditLog.table.action')}</TableHead>
                            <TableHead>{t('admin.owner.auditLog.table.details')}</TableHead>
                            <TableHead className="text-right">{t('admin.owner.auditLog.table.time')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow><TableCell colSpan={4} className="text-center h-24">{t('admin.common.loading')}</TableCell></TableRow>
                        ) : logs.length === 0 ? (
                             <TableRow><TableCell colSpan={4} className="text-center h-24">{t('admin.owner.auditLog.table.noLogs')}</TableCell></TableRow>
                        ) : logs.map(log => (
                            <TableRow key={log.id}>
                                <TableCell>
                                    <div className="font-medium">{log.userName}</div>
                                    <div className="text-xs text-muted-foreground">{log.userEmail}</div>
                                </TableCell>
                                <TableCell>
                                    <Badge variant="secondary">{formatLogAction(log.action)}</Badge>
                                </TableCell>
                                <TableCell className="text-xs">
                                    <pre className="font-mono bg-muted p-2 rounded-md overflow-x-auto">{JSON.stringify(log.details, null, 2)}</pre>
                                </TableCell>
                                <TableCell className="text-right text-xs text-muted-foreground">
                                    {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    )
}

function StorageManagementCard() {
    const { t } = useI18n();
    const { toast } = useToast();
    const [screenshotCount, setScreenshotCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isDeleting, setIsDeleting] = useState(false);

    const fetchScreenshots = async () => {
        setIsLoading(true);
        try {
            const files = await listPaymentScreenshots();
            setScreenshotCount(files.length);
        } catch (e) {
            toast({ title: t('admin.common.error'), description: t('admin.owner.storage.toast.fetchError'), variant: 'destructive'});
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        fetchScreenshots();
    }, []);

    const handleClearScreenshots = async () => {
        setIsDeleting(true);
        try {
            const files = await listPaymentScreenshots();
            if (files.length === 0) {
                toast({ title: t('admin.owner.storage.toast.emptyTitle'), description: t('admin.owner.storage.toast.emptyDescription') });
                return;
            }
            const fileNames = files.map(f => f.name);
            await deletePaymentScreenshots(fileNames);
            toast({ title: t('admin.owner.storage.toast.deleteSuccessTitle'), description: t('admin.owner.storage.toast.deleteSuccessDescription', { count: fileNames.length }) });
            setScreenshotCount(0); // Update count immediately
        } catch(e) {
            toast({ title: t('admin.common.error'), description: t('admin.owner.storage.toast.deleteError'), variant: 'destructive'});
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('admin.owner.storage.title')}</CardTitle>
                <CardDescription>{t('admin.owner.storage.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                        <HardDrive className="h-8 w-8 text-muted-foreground"/>
                        <div>
                            <p className="font-semibold">{t('admin.owner.storage.itemTitle')}</p>
                            <p className="text-sm text-muted-foreground">
                                {isLoading ? t('admin.owner.storage.loading') : t('admin.owner.storage.itemDescription', { count: screenshotCount })}
                            </p>
                        </div>
                    </div>
                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" disabled={isLoading || isDeleting || screenshotCount === 0}>
                                {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                                {t('admin.owner.storage.clearButton')}
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>{t('admin.owner.storage.dialogTitle')}</AlertDialogTitle>
                                <AlertDialogDescription>
                                    {t('admin.owner.storage.dialogDescription', { count: screenshotCount })}
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>{t('admin.owner.storage.dialogCancel')}</AlertDialogCancel>
                                <AlertDialogAction onClick={handleClearScreenshots}>{t('admin.owner.storage.dialogConfirm')}</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </CardContent>
        </Card>
    )
}


export default function OwnerPanelPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const { t } = useI18n();

  const fetchUsers = async () => {
    setIsLoading(true);
    const allUsers = await getUsers();
    setUsers(allUsers);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (targetUser: User, newRole: 'admin' | 'customer') => {
    if (targetUser.role === 'owner') {
      toast({ title: t('admin.owner.toast.forbiddenTitle'), description: t('admin.owner.toast.changeOwnerError'), variant: 'destructive' });
      return;
    }
    if (targetUser.id === currentUser?.id) {
        toast({ title: t('admin.owner.toast.forbiddenTitle'), description: t('admin.owner.toast.changeSelfError'), variant: 'destructive' });
        return;
    }
    try {
      await updateUserRole(targetUser.id, newRole);
      toast({ title: t('admin.owner.toast.roleUpdateSuccessTitle'), description: `${targetUser.name}'s role has been changed to ${newRole}.` });
      fetchUsers(); // Refresh the user list
    } catch (error) {
      toast({ title: t('admin.owner.toast.roleUpdateErrorTitle'), description: t('admin.owner.toast.roleUpdateErrorDescription'), variant: 'destructive' });
    }
  };

  const handleAnalyticsAccessChange = async (targetUser: User, canView: boolean) => {
    if (targetUser.role === 'owner') return;
    try {
      await updateUserAnalyticsAccess(targetUser.id, canView);
       toast({ title: t('admin.owner.toast.analyticsUpdateSuccessTitle'), description: `${targetUser.name}'s analytics access has been ${canView ? 'granted' : 'revoked'}.` });
       fetchUsers();
    } catch (error) {
        toast({ title: t('admin.owner.toast.roleUpdateErrorTitle'), description: t('admin.owner.toast.analyticsUpdateErrorDescription'), variant: 'destructive' });
    }
  }
  
  const getInitials = (name: string) => {
    const names = name.split(' ');
    if (names.length > 1) {
      return `${names[0][0]}${names[names.length - 1][0]}`;
    }
    return names[0].substring(0, 2);
  };
  
  if (currentUser?.role !== 'owner') {
     return (
      <div className="flex h-full w-full items-center justify-center">
        <Card className="w-full max-w-md text-center">
            <CardHeader>
                <CardTitle className="text-2xl">{t('admin.owner.accessDenied.title')}</CardTitle>
                <CardDescription>{t('admin.owner.accessDenied.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <Shield className="h-16 w-16 mx-auto text-destructive"/>
            </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t('admin.owner.title')}</h1>
      
      <Card>
        <CardHeader>
          <CardTitle>{t('admin.owner.manageRoles.title')}</CardTitle>
          <CardDescription>{t('admin.owner.manageRoles.description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('admin.owner.table.user')}</TableHead>
                <TableHead>{t('admin.owner.table.currentRole')}</TableHead>
                <TableHead>{t('admin.owner.table.setAsAdmin')}</TableHead>
                <TableHead className="text-right">{t('admin.owner.table.viewAnalytics')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={4} className="text-center h-24">{t('admin.owner.table.loading')}</TableCell></TableRow>
              ) : (
                users.map(user => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarImage src={user.avatar} alt={user.name} />
                          <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium">{user.name}</div>
                          <div className="text-sm text-muted-foreground">{user.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.role === 'owner' ? 'destructive' : user.role === 'admin' ? 'secondary' : 'outline'}>
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                       {user.role !== 'owner' && (
                         <Switch
                           checked={user.role === 'admin'}
                           onCheckedChange={(isChecked) => {
                             handleRoleChange(user, isChecked ? 'admin' : 'customer');
                           }}
                           aria-label={`Toggle admin role for ${user.name}`}
                         />
                       )}
                    </TableCell>
                    <TableCell className="text-right">
                       {user.role !== 'owner' && (
                         <Switch
                           checked={user.canViewAnalytics}
                           onCheckedChange={(isChecked) => {
                            handleAnalyticsAccessChange(user, isChecked)
                           }}
                           aria-label={`Toggle analytics access for ${user.name}`}
                         />
                       )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Separator />

      <AuditLogCard />

      <Separator />

      <StorageManagementCard />

    </div>
  );
}
