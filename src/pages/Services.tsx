import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Layout } from '@/components/layout/Layout';
import { ServiceCard } from '@/components/services/ServiceCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { categories, ServiceCategory } from '@/lib/categories';
import { useGeolocation } from '@/hooks/useGeolocation';
import { supabase } from '@/integrations/supabase/client';
import { Search, MapPin, Loader2, Filter } from 'lucide-react';

interface Service {
  id: string;
  title: string;
  description: string | null;
  category: 'plumbing' | 'electrical' | 'home_shifting' | 'construction' | 'solar_panel' | 'labor';
  base_rate: number;
  latitude: number;
  longitude: number;
  address: string | null;
  availability_start: string;
  availability_end: string;
  provider: {
    id: string;
    full_name: string;
    phone: string | null;
    avatar_url: string | null;
  };
}

const Services: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | null>(
    (searchParams.get('category') as ServiceCategory) || null
  );

  const { latitude, longitude, loading: locationLoading, getCurrentPosition } = useGeolocation();

  useEffect(() => {
    fetchServices();
  }, [selectedCategory]);

  const fetchServices = async () => {
    setLoading(true);
    
    let query = supabase
      .from('services')
      .select(`
        id,
        title,
        description,
        category,
        base_rate,
        latitude,
        longitude,
        address,
        availability_start,
        availability_end,
        provider:profiles!services_provider_id_fkey (
          id,
          full_name,
          phone,
          avatar_url
        )
      `)
      .eq('is_active', true);

    if (selectedCategory) {
      query = query.eq('category', selectedCategory);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching services:', error);
    } else {
      setServices(data as unknown as Service[]);
    }

    setLoading(false);
  };

  const handleCategoryClick = (categoryId: ServiceCategory | null) => {
    setSelectedCategory(categoryId);
    if (categoryId) {
      setSearchParams({ category: categoryId });
    } else {
      setSearchParams({});
    }
  };

  const filteredServices = services.filter((service) =>
    service.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    service.provider.full_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const userLocation = latitude && longitude ? { latitude, longitude } : null;

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-4xl font-display font-bold text-foreground mb-2"
          >
            Browse Services
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground"
          >
            Find and book trusted service providers near you
          </motion.p>
        </div>

        {/* Filters */}
        <div className="mb-8 space-y-4">
          {/* Search & Location */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <Input
                placeholder="Search services or providers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button
              variant="outline"
              onClick={getCurrentPosition}
              disabled={locationLoading}
              className="gap-2"
            >
              {locationLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MapPin className="w-4 h-4" />
              )}
              {userLocation ? 'Location Enabled' : 'Enable Location'}
            </Button>
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap gap-2">
            <Badge
              variant={selectedCategory === null ? 'default' : 'outline'}
              className="cursor-pointer px-4 py-2"
              onClick={() => handleCategoryClick(null)}
            >
              All Services
            </Badge>
            {categories.map((category) => (
              <Badge
                key={category.id}
                variant={selectedCategory === category.id ? 'default' : 'outline'}
                className="cursor-pointer px-4 py-2"
                onClick={() => handleCategoryClick(category.id)}
              >
                {category.name}
              </Badge>
            ))}
          </div>
        </div>

        {/* Services Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="text-center py-20">
            <Filter className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              No services found
            </h3>
            <p className="text-muted-foreground mb-4">
              {selectedCategory
                ? 'Try selecting a different category or clearing filters'
                : 'Be the first to offer services in this category'}
            </p>
            <Button variant="outline" onClick={() => handleCategoryClick(null)}>
              Clear Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((service, index) => (
              <ServiceCard
                key={service.id}
                service={service}
                userLocation={userLocation}
                index={index}
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Services;
