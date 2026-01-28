import { Wrench, Zap, Truck, Building2, Sun, Users } from 'lucide-react';

export type ServiceCategory = 'plumbing' | 'electrical' | 'home_shifting' | 'construction' | 'solar_panel' | 'labor';

export interface CategoryInfo {
  id: ServiceCategory;
  name: string;
  description: string;
  icon: typeof Wrench;
  color: string;
  bgColor: string;
}

export const categories: CategoryInfo[] = [
  {
    id: 'plumbing',
    name: 'Plumbing',
    description: 'Pipe repairs, installations, and water system maintenance',
    icon: Wrench,
    color: 'text-blue-600',
    bgColor: 'bg-blue-100',
  },
  {
    id: 'electrical',
    name: 'Electrical',
    description: 'Wiring, repairs, installations, and electrical maintenance',
    icon: Zap,
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-100',
  },
  {
    id: 'home_shifting',
    name: 'Home Shifting',
    description: 'Moving services, packing, and transportation',
    icon: Truck,
    color: 'text-green-600',
    bgColor: 'bg-green-100',
  },
  {
    id: 'construction',
    name: 'Construction',
    description: 'Building, renovation, and construction work',
    icon: Building2,
    color: 'text-orange-600',
    bgColor: 'bg-orange-100',
  },
  {
    id: 'solar_panel',
    name: 'Solar Panel',
    description: 'Solar panel installation and maintenance',
    icon: Sun,
    color: 'text-amber-600',
    bgColor: 'bg-amber-100',
  },
  {
    id: 'labor',
    name: 'Labor',
    description: 'General labor and workforce hiring',
    icon: Users,
    color: 'text-purple-600',
    bgColor: 'bg-purple-100',
  },
];

export function getCategoryInfo(category: ServiceCategory): CategoryInfo {
  return categories.find(c => c.id === category) || categories[0];
}
