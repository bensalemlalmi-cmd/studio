'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, XAxis, YAxis, Tooltip as RechartsTooltip, Legend, Cell } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import type { InventoryItem, Store } from '@/lib/types';
import { useLanguage } from '@/context/language-provider';

interface AdminChartsProps {
  inventory: InventoryItem[];
  stores: Store[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

export function AdminCharts({ inventory }: AdminChartsProps) {
  const { t } = useLanguage();

  const { categoryDistribution, warehouseValueDistribution } = useMemo(() => {
    // Category distribution
    const categoryCounts = inventory.reduce((acc, item) => {
      const category = item.category || 'Non classé';
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const categoryDistributionData = Object.entries(categoryCounts).map(([name, value]) => ({ name, value, fill: COLORS[Math.floor(Math.random() * COLORS.length)] }));

    // Warehouse value distribution
    const warehouseValues = inventory.reduce((acc, item) => {
      const warehouse = item.warehouse;
      const itemValue = item.qty * item.pmp;
      acc[warehouse] = (acc[warehouse] || 0) + itemValue;
      return acc;
    }, {} as Record<string, number>);

    const warehouseValueDistributionData = Object.entries(warehouseValues).map(([name, totalValue]) => ({ name, totalValue }));

    return {
      categoryDistribution: categoryDistributionData,
      warehouseValueDistribution: warehouseValueDistributionData,
    };
  }, [inventory]);

  const chartConfig = {
    totalValue: {
      label: 'Valeur (DA)',
      color: 'hsl(var(--chart-1))',
    },
    items: {
        label: t('adminDashboard.items', {count: ''}).trim(),
        color: 'hsl(var(--chart-2))',
    }
  };


  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
            <CardHeader>
                <CardTitle>{t('adminDashboard.warehouseValueTitle')}</CardTitle>
                <CardDescription>{t('adminDashboard.warehouseValueDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                    <BarChart accessibilityLayer data={warehouseValueDistribution}>
                        <CartesianGrid vertical={false} />
                        <XAxis
                            dataKey="name"
                            tickLine={false}
                            tickMargin={10}
                            axisLine={false}
                            tickFormatter={(value) => value.slice(0, 3)}
                        />
                        <YAxis />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="totalValue" fill="var(--color-totalValue)" radius={4} />
                    </BarChart>
                </ChartContainer>
            </CardContent>
        </Card>
        <Card className="lg:col-span-3">
             <CardHeader>
                <CardTitle>{t('adminDashboard.categoryDistributionTitle')}</CardTitle>
                <CardDescription>{t('adminDashboard.categoryDistributionDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
                 <ChartContainer
                    config={chartConfig}
                    className="mx-auto aspect-square h-[250px]"
                >
                    <PieChart>
                         <ChartTooltip content={<ChartTooltipContent nameKey="value" />} />
                        <Pie data={categoryDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80}>
                            {categoryDistribution.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                         <Legend
                            content={({ payload }) => {
                                return (
                                <ul className="flex flex-wrap gap-x-4 gap-y-1 justify-center mt-4 text-xs">
                                    {payload?.map((entry, index) => (
                                        <li key={`item-${index}`} className="flex items-center gap-1.5">
                                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                                            <span>{entry.value}</span>
                                        </li>
                                    ))}
                                </ul>
                                )
                            }}
                            />
                    </PieChart>
                </ChartContainer>
            </CardContent>
        </Card>
    </div>
  );
}
