'use client';

import React, { useState, useEffect, useRef } from 'react';
import type { InventoryItem } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Edit, Search, Loader2 } from 'lucide-react';
import { Label } from '../ui/label';
import { useFirestore } from '@/firebase';
import { doc, writeBatch } from 'firebase/firestore';


const normalize = (str: string): string => {
  if (!str) return '';
  return str.trim().charAt(0).toUpperCase() + str.trim().slice(1).toLowerCase();
};

interface EditCategorySubDialogProps {
    categoryName: string;
    warehouseName: string;
    onFinished: () => void;
    allItems: InventoryItem[];
}

function EditCategorySubDialog({ categoryName, warehouseName, onFinished, allItems }: EditCategorySubDialogProps) {
    const { t } = useLanguage();
    const { toast } = useToast();
    const firestore = useFirestore();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [newName, setNewName] = useState(categoryName);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firestore || !newName || newName === categoryName) {
            onFinished();
            return;
        }
        setIsSubmitting(true);
        try {
            // Client-side filtering to handle potential case-mismatches in DB
            const itemsToUpdate = allItems.filter(item => 
                item.warehouse === warehouseName && 
                normalize(item.category) === categoryName
            );

            if (itemsToUpdate.length > 0) {
                const batch = writeBatch(firestore);
                const normalizedNewName = normalize(newName);
                itemsToUpdate.forEach(item => {
                    const docRef = doc(firestore, 'inventoryItems', item.id);
                    batch.update(docRef, { category: normalizedNewName });
                });
                await batch.commit();
                toast({ title: t('adminDashboard.success'), description: "La catégorie a été mise à jour avec succès." });
            } else {
                 toast({ title: "Information", description: "Aucun article trouvé pour cette catégorie. Aucune mise à jour n'a été effectuée." });
            }
            onFinished();
        } catch (error: any) {
            toast({ variant: 'destructive', title: t('adminDashboard.error'), description: error.message });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>{t('categoryManagement.editTitle')}</DialogTitle>
                <DialogDescription>{t('categoryManagement.editDescription')} "{categoryName}"</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-4 py-4">
                <div className="space-y-2">
                    <Label htmlFor="newName">{t('categoryManagement.newName')}</Label>
                    <Input id="newName" name="newName" value={newName} onChange={(e) => setNewName(e.target.value)} required />
                </div>
                <DialogFooter>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {t('itemForm.saveChanges')}
                    </Button>
                </DialogFooter>
            </form>
        </DialogContent>
    );
}


interface CategoryManagementDialogProps {
    categories: string[];
    warehouseName: string;
    children: React.ReactNode;
    allItems: InventoryItem[];
}

export function CategoryManagementDialog({ categories, warehouseName, children, allItems }: CategoryManagementDialogProps) {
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
                    warehouseName={warehouseName} 
                    allItems={allItems}
                    onFinished={() => {
                        setEditDialogOpen(false);
                        setOpen(false); // Close main dialog as well to force refresh
                    }}
                />
            </Dialog>
        </>
    );
}
