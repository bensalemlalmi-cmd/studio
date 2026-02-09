'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { InventoryItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/language-provider';
import { useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { PlusCircle } from 'lucide-react';

const addStockSchema = z.object({
  quantityToAdd: z.coerce.number().min(1, 'La quantité doit être positive.'),
  priceForNewStock: z.coerce.number().min(0, 'Le prix ne peut pas être négatif.'),
});

type AddStockFormValues = z.infer<typeof addStockSchema>;

interface AddStockDialogProps {
  item: InventoryItem;
  children: React.ReactNode;
  onStockAdded?: () => void;
}

export function AddStockDialog({ item, children, onStockAdded }: AddStockDialogProps) {
  const { t } = useLanguage();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<AddStockFormValues>({
    resolver: zodResolver(addStockSchema),
    defaultValues: {
      quantityToAdd: 1,
      priceForNewStock: item.pmp || 0,
    },
  });

  const onSubmit = (values: AddStockFormValues) => {
    if (!firestore) return;

    const { quantityToAdd, priceForNewStock } = values;

    const oldQty = item.qty;
    const oldPmp = item.pmp;
    const newTotalQty = oldQty + quantityToAdd;

    const newPmp = newTotalQty > 0
      ? ((oldQty * oldPmp) + (quantityToAdd * priceForNewStock)) / newTotalQty
      : priceForNewStock;

    const itemRef = doc(firestore, 'inventoryItems', item.id);
    const dataToUpdate = {
      qty: newTotalQty,
      pmp: newPmp,
    };

    updateDocumentNonBlocking(itemRef, dataToUpdate);

    toast({
      title: t('adminDashboard.success'),
      description: `${quantityToAdd} x ${item.itemName} ont été ajoutés au stock.`,
    });
    setOpen(false);
    onStockAdded?.();
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ajouter du Stock - {item.itemName}</DialogTitle>
          <DialogDescription>Ajoutez une nouvelle quantité de cet article au stock. Le prix moyen pondéré (PMP) sera recalculé.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <div className="p-4 border rounded-md bg-muted/50">
                <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                        <p className="text-muted-foreground">Quantité Actuelle</p>
                        <p className="font-bold">{item.qty} {item.unit}</p>
                    </div>
                    <div>
                        <p className="text-muted-foreground">PMP Actuel</p>
                        <p className="font-bold">{item.pmp.toFixed(2)} DA</p>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={form.control}
                    name="quantityToAdd"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Quantité à ajouter</FormLabel>
                            <FormControl>
                                <Input type="number" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="priceForNewStock"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Prix d'achat unitaire</FormLabel>
                            <FormControl>
                                <Input type="number" step="0.01" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </div>
            <DialogFooter>
              <Button type="submit">
                <PlusCircle className="mr-2 h-4 w-4" />
                Ajouter au stock
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
