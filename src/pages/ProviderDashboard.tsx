import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useGeolocation } from '@/hooks/useGeolocation';
import { supabase } from '@/integrations/supabase/client';
import { categories, getCategoryInfo, ServiceCategory } from '@/lib/categories';
import { formatPKR } from '@/lib/distance';
import {
  Loader2,
  Plus,
  MapPin,
  Clock,
  Phone,
  Edit2,
  Trash2,
  User,
  Calendar,
  CheckCircle,
  XCircle,
} from 'lucide-react';

const serviceSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().optional(),
  category: z.string().min(1, 'Please select a category'),
  baseRate: z.number().min(600, 'Minimum rate is 600 PKR').max(2000, 'Maximum rate is 2000 PKR'),
  address: z.string().min(5, 'Please enter your service location'),
  availabilityStart: z.string().min(1, 'Please set start time'),
  availabilityEnd: z.string().min(1, 'Please set end time'),
});

type ServiceFormData = z.infer<typeof serviceSchema>;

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
  is_active: boolean;
}

interface Booking {
  id: string;
  scheduled_date: string;
  scheduled_time: string;
  customer_address: string | null;
  estimated_cost: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  customer: {
    full_name: string;
    phone: string | null;
  };
  service: {
    title: string;
  };
}

const ProviderDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, updateProfile } = useAuth();
  const { toast } = useToast();
  const { latitude, longitude, getCurrentPosition } = useGeolocation();

  const [services, setServices] = useState<Service[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'services' | 'bookings'>('services');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ServiceFormData>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      baseRate: 1000,
      availabilityStart: '09:00',
      availabilityEnd: '18:00',
    },
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }
    if (profile) {
      if (profile.role !== 'provider') {
        navigate('/dashboard');
        return;
      }
      fetchData();
    }
  }, [user, profile, authLoading]);

  useEffect(() => {
    // Update profile with phone if not set
    if (profile && !profile.phone) {
      // This is a placeholder - in real app, you'd have a proper phone update flow
    }
  }, [profile]);

  const fetchData = async () => {
    if (!profile) return;

    // Fetch services
    const { data: servicesData, error: servicesError } = await supabase
      .from('services')
      .select('*')
      .eq('provider_id', profile.id)
      .order('created_at', { ascending: false });

    if (servicesError) {
      console.error('Error fetching services:', servicesError);
    } else {
      setServices(servicesData as Service[]);
    }

    // Fetch bookings
    const { data: bookingsData, error: bookingsError } = await supabase
      .from('bookings')
      .select(`
        id,
        scheduled_date,
        scheduled_time,
        customer_address,
        estimated_cost,
        status,
        customer:profiles!bookings_customer_id_fkey (
          full_name,
          phone
        ),
        service:services!bookings_service_id_fkey (
          title
        )
      `)
      .eq('provider_id', profile.id)
      .order('created_at', { ascending: false });

    if (bookingsError) {
      console.error('Error fetching bookings:', bookingsError);
    } else {
      setBookings(bookingsData as unknown as Booking[]);
    }

    setLoading(false);
  };

  const onSubmitService = async (data: ServiceFormData) => {
    if (!profile || !latitude || !longitude) {
      toast({
        title: 'Location Required',
        description: 'Please enable location to add a service',
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);

    const { error } = await supabase.from('services').insert({
      provider_id: profile.id,
      title: data.title,
      description: data.description || null,
      category: data.category as ServiceCategory,
      base_rate: data.baseRate,
      latitude: latitude,
      longitude: longitude,
      address: data.address,
      availability_start: data.availabilityStart,
      availability_end: data.availabilityEnd,
    });

    if (error) {
      console.error('Error creating service:', error);
      toast({
        title: 'Error',
        description: 'Failed to create service',
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Service Created',
        description: 'Your service is now live!',
      });
      setDialogOpen(false);
      reset();
      fetchData();
    }

    setSubmitting(false);
  };

  const toggleServiceStatus = async (serviceId: string, isActive: boolean) => {
    const { error } = await supabase
      .from('services')
      .update({ is_active: !isActive })
      .eq('id', serviceId);

    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to update service',
        variant: 'destructive',
      });
    } else {
      fetchData();
    }
  };

  const updateBookingStatus = async (bookingId: string, status: 'confirmed' | 'completed' | 'cancelled') => {
    const { error } = await supabase
      .from('bookings')
      .update({ status })
      .eq('id', bookingId);

    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to update booking',
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'Booking Updated',
        description: `Booking ${status}`,
      });
      fetchData();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-warning/10 text-warning border-warning/20';
      case 'confirmed':
        return 'bg-primary/10 text-primary border-primary/20';
      case 'completed':
        return 'bg-success/10 text-success border-success/20';
      case 'cancelled':
        return 'bg-destructive/10 text-destructive border-destructive/20';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  if (authLoading || loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-2xl md:text-3xl font-display font-bold text-foreground mb-2"
            >
              Provider Dashboard
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-muted-foreground"
            >
              Manage your services and bookings
            </motion.p>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Add Service
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Add New Service</DialogTitle>
              </DialogHeader>

              <form onSubmit={handleSubmit(onSubmitService)} className="space-y-4 mt-4">
                {/* Location Check */}
                <div className="bg-muted rounded-lg p-4">
                  {latitude && longitude ? (
                    <div className="flex items-center gap-2 text-success">
                      <CheckCircle className="w-5 h-5" />
                      <span>Location enabled</span>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={getCurrentPosition}
                      className="gap-2 w-full"
                    >
                      <MapPin className="w-4 h-4" />
                      Enable Location (Required)
                    </Button>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select onValueChange={(value) => setValue('category', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.category && (
                    <p className="text-sm text-destructive">{errors.category.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title">Service Title</Label>
                  <Input
                    id="title"
                    placeholder="e.g., Professional Plumbing Services"
                    {...register('title')}
                  />
                  {errors.title && (
                    <p className="text-sm text-destructive">{errors.title.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe your services..."
                    rows={3}
                    {...register('description')}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="baseRate">Base Rate (PKR 600-2000)</Label>
                  <Input
                    id="baseRate"
                    type="number"
                    min={600}
                    max={2000}
                    {...register('baseRate', { valueAsNumber: true })}
                  />
                  {errors.baseRate && (
                    <p className="text-sm text-destructive">{errors.baseRate.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Service Location</Label>
                  <Input
                    id="address"
                    placeholder="Your service area address"
                    {...register('address')}
                  />
                  {errors.address && (
                    <p className="text-sm text-destructive">{errors.address.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="availabilityStart">Available From</Label>
                    <Input
                      id="availabilityStart"
                      type="time"
                      {...register('availabilityStart')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="availabilityEnd">Available Until</Label>
                    <Input
                      id="availabilityEnd"
                      type="time"
                      {...register('availabilityEnd')}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={submitting || !latitude || !longitude}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Service'
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Profile Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-elevated p-6 mb-8"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full gradient-primary flex items-center justify-center">
              <User className="w-7 h-7 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-card-foreground">
                {profile?.full_name}
              </h2>
              <div className="flex gap-4 text-sm text-muted-foreground">
                <span>{services.length} service{services.length !== 1 ? 's' : ''}</span>
                <span>{bookings.filter(b => b.status === 'pending').length} pending booking{bookings.filter(b => b.status === 'pending').length !== 1 ? 's' : ''}</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <Button
            variant={activeTab === 'services' ? 'default' : 'outline'}
            onClick={() => setActiveTab('services')}
          >
            My Services
          </Button>
          <Button
            variant={activeTab === 'bookings' ? 'default' : 'outline'}
            onClick={() => setActiveTab('bookings')}
          >
            Bookings
            {bookings.filter(b => b.status === 'pending').length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {bookings.filter(b => b.status === 'pending').length}
              </Badge>
            )}
          </Button>
        </div>

        {/* Content */}
        {activeTab === 'services' ? (
          services.length === 0 ? (
            <div className="text-center py-16">
              <Plus className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No services yet
              </h3>
              <p className="text-muted-foreground mb-6">
                Create your first service to start receiving bookings
              </p>
              <Button onClick={() => setDialogOpen(true)}>Add Service</Button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {services.map((service, index) => {
                const categoryInfo = getCategoryInfo(service.category);
                const Icon = categoryInfo.icon;

                return (
                  <motion.div
                    key={service.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="card-elevated p-5"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div
                        className={`w-10 h-10 rounded-lg ${categoryInfo.bgColor} ${categoryInfo.color} flex items-center justify-center`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <Badge variant={service.is_active ? 'default' : 'secondary'}>
                        {service.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>

                    <h3 className="font-semibold text-card-foreground mb-1">
                      {service.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      {categoryInfo.name}
                    </p>

                    <div className="space-y-1 text-sm text-muted-foreground mb-4">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        {service.availability_start} - {service.availability_end}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="font-bold text-primary">
                        {formatPKR(service.base_rate)}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleServiceStatus(service.id, service.is_active)}
                      >
                        {service.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )
        ) : (
          bookings.length === 0 ? (
            <div className="text-center py-16">
              <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No bookings yet
              </h3>
              <p className="text-muted-foreground">
                Bookings will appear here when customers book your services
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking, index) => (
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="card-elevated p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-card-foreground">
                          {booking.service.title}
                        </h3>
                        <Badge
                          variant="outline"
                          className={getStatusColor(booking.status)}
                        >
                          {booking.status}
                        </Badge>
                      </div>

                      <p className="text-sm text-muted-foreground mb-2">
                        Customer: {booking.customer.full_name}
                      </p>

                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {new Date(booking.scheduled_date).toLocaleDateString()}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {booking.scheduled_time}
                        </div>
                        {booking.customer.phone && (
                          <a
                            href={`tel:${booking.customer.phone}`}
                            className="flex items-center gap-1 text-primary hover:underline"
                          >
                            <Phone className="w-4 h-4" />
                            {booking.customer.phone}
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-lg text-primary mb-2">
                        {formatPKR(booking.estimated_cost)}
                      </p>

                      {booking.status === 'pending' && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => updateBookingStatus(booking.id, 'confirmed')}
                          >
                            <CheckCircle className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => updateBookingStatus(booking.id, 'cancelled')}
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      )}

                      {booking.status === 'confirmed' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateBookingStatus(booking.id, 'completed')}
                        >
                          Mark Complete
                        </Button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )
        )}
      </div>
    </Layout>
  );
};

export default ProviderDashboard;
