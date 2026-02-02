'use client';

import React, { useState, useEffect, useActionState, useRef } from 'react';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { editCategoryAction } from '@/app/actions';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Edit, Search } from 'lucide-react';
import { Label } from '../ui/label';

interface EditCategorySubDialogProps {
    categoryName: string;
    warehouseId: string;
    onFinished: () => void;
}

function EditCategorySubDialog({ categoryName, warehouseId, onFinished }: EditCategorySubDialogProps) {
    const { t } = useLanguage();
    const [state, formAction] = useActionState(editCategoryAction, undefined);
    const formRef = useRef<HTMLFormElement>(null);
    const { toast } = useToast();

    useEffect(() => {
        if (state?.success) {
            toast({ title: t('adminDashboard.success'), description: state.message });
            onFinished();
        } else if (state?.message && !state.errors) {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: state.message });
        }
    }, [state, toast, t, onFinished]);
    
    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>{t('categoryManagement.editTitle')}</DialogTitle>
                <DialogDescription>{t('categoryManagement.editDescription')} "{categoryName}"</DialogDescription>
            </DialogHeader>
            <form action={formAction} ref={formRef} className="space-y-4 py-4">
                <input type="hidden" name="oldName" value={categoryName} />
                <input type="hidden" name="warehouseId" value={warehouseId} />
                <div className="space-y-2">
                    <Label htmlFor="newName">{t('categoryManagement.newName')}</Label>
                    <Input id="newName" name="newName" defaultValue={categoryName} required />
                    {state?.errors?.newName && <p className="text-sm text-destructive">{state.errors.newName[0]}</p>}
                </div>
                <DialogFooter>
                    <Button type="submit">{t('itemForm.saveChanges')}</Button>
                </DialogFooter>
            </form>
        </DialogContent>
    );
}


interface CategoryManagementDialogProps {
    categories: string[];
    warehouseId: string;
    children: React.ReactNode;
}

export function CategoryManagementDialog({ categories, warehouseId, children }: CategoryManagementDialogProps) {
    const { t } = useLanguage();
    const [open, setOpen] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (open) {
          setSearchTerm(''); // Reset search on open
        }
    }, [open]);

    const filteredCategories = categories.filter(c =>
        c.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>{children}</DialogTrigger>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t('categoryManagement.title')}</DialogTitle>
                        <DialogDescription>{t('categoryManagement.description')}</DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={t('categoryManagement.searchPlaceholder')}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>

                        <ScrollArea className="h-72 border rounded-md p-2">
                            {filteredCategories.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-4">{searchTerm ? t('deliveryNote.noResults') : t('categoryManagement.noCategories')}</p>
                            ) : (
                                <div className="space-y-2">
                                    {filteredCategories.map((category) => (
                                        <div key={category} className="flex items-center justify-between p-2 rounded-md hover:bg-muted">
                                            <span className="text-sm font-medium">{category}</span>
                                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                                                setSelectedCategory(category);
                                                setEditDialogOpen(true);
                                            }}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </ScrollArea>
                    </div>
                </DialogContent>
            </Dialog>
            <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                <EditCategorySubDialog 
                    categoryName={selectedCategory} 
                    warehouseId={warehouseId} 
                    onFinished={() => {
                        setEditDialogOpen(false);
                        setOpen(false); // Close main dialog as well to force refresh
                    }}
                />
            </Dialog>
        </>
    );
}
