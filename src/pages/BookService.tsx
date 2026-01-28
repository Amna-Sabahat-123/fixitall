import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useGeolocation } from '@/hooks/useGeolocation';
import { supabase } from '@/integrations/supabase/client';
import { getCategoryInfo } from '@/lib/categories';
import { calculateDistance, calculateEstimatedCost, formatPKR } from '@/lib/distance';
import {
  Loader2,
  MapPin,
  Phone,
  Clock,
  Calendar,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

const bookingSchema = z.object({
  scheduledDate: z.string().min(1, 'Please select a date'),
  scheduledTime: z.string().min(1, 'Please select a time'),
  address: z.string().min(5, 'Please enter your address'),
  notes: z.string().optional(),
});

type BookingFormData = z.infer<typeof bookingSchema>;

interface ServiceDetail {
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
  available_days: string[];
  provider: {
    id: string;
    full_name: string;
    phone: string | null;
    avatar_url: string | null;
  };
}

const BookService: React.FC = () => {
  const { serviceId } = useParams<{ serviceId: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const { latitude, longitude, loading: locationLoading, getCurrentPosition } = useGeolocation();

  const [service, setService] = useState<ServiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BookingFormData>({
    resolver: zodResolver(bookingSchema),
  });

  useEffect(() => {
    if (!user) {
      navigate('/login', { state: { from: `/book/${serviceId}` } });
      return;
    }
    fetchService();
  }, [serviceId, user]);

  const fetchService = async () => {
    if (!serviceId) return;

    const { data, error } = await supabase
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
        available_days,
        provider:profiles!services_provider_id_fkey (
          id,
          full_name,
          phone,
          avatar_url
        )
      `)
      .eq('id', serviceId)
      .single();

    if (error) {
      console.error('Error fetching service:', error);
      toast({
        title: 'Error',
        description: 'Service not found',
        variant: 'destructive',
      });
      navigate('/services');
    } else {
      setService(data as unknown as ServiceDetail);
    }

    setLoading(false);
  };

  const estimatedCost = service && latitude && longitude
    ? calculateEstimatedCost(
        service.base_rate,
        calculateDistance(
          latitude,
          longitude,
          Number(service.latitude),
          Number(service.longitude)
        )
      )
    : null;

  const onSubmit = async (data: BookingFormData) => {
    if (!service || !profile || !latitude || !longitude || !estimatedCost) {
      toast({
        title: 'Error',
        description: 'Please enable location to proceed with booking',
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);

    const { error } = await supabase.from('bookings').insert({
      customer_id: profile.id,
      service_id: service.id,
      provider_id: service.provider.id,
      customer_latitude: latitude,
      customer_longitude: longitude,
      customer_address: data.address,
      estimated_cost: estimatedCost.totalCost,
      distance_km: estimatedCost.distanceKm,
      travel_cost: estimatedCost.travelCost,
      scheduled_date: data.scheduledDate,
      scheduled_time: data.scheduledTime,
      notes: data.notes || null,
      status: 'pending',
    });

    if (error) {
      console.error('Error creating booking:', error);
      toast({
        title: 'Booking Failed',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
    } else {
      setBookingSuccess(true);
      toast({
        title: 'Booking Confirmed!',
        description: 'Your service has been booked successfully.',
      });
    }

    setSubmitting(false);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!service) {
    return null;
  }

  const categoryInfo = getCategoryInfo(service.category);
  const Icon = categoryInfo.icon;

  if (bookingSuccess) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-lg mx-auto text-center"
          >
            <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-success" />
            </div>
            <h1 className="text-2xl font-display font-bold text-foreground mb-4">
              Booking Confirmed!
            </h1>
            <p className="text-muted-foreground mb-6">
              Your booking with {service.provider.full_name} has been confirmed.
              You can now contact the provider directly.
            </p>

            <div className="card-elevated p-6 mb-6 text-left">
              <h3 className="font-semibold mb-4">Provider Contact</h3>
              <a
                href={`tel:${service.provider.phone}`}
                className="flex items-center gap-3 text-primary hover:underline"
              >
                <Phone className="w-5 h-5" />
                {service.provider.phone}
              </a>
            </div>

            <div className="flex gap-4 justify-center">
              <Button onClick={() => navigate('/dashboard')}>
                View My Bookings
              </Button>
              <Button variant="outline" onClick={() => navigate('/services')}>
                Browse More Services
              </Button>
            </div>
          </motion.div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl md:text-3xl font-display font-bold text-foreground mb-8"
          >
            Book Service
          </motion.h1>

          <div className="grid gap-8 md:grid-cols-5">
            {/* Service Info */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="md:col-span-2"
            >
              <div className="card-elevated p-6 sticky top-24">
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className={`w-12 h-12 rounded-xl ${categoryInfo.bgColor} ${categoryInfo.color} flex items-center justify-center`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-card-foreground">
                      {service.provider.full_name}
                    </h3>
                    <p className="text-sm text-muted-foreground">{categoryInfo.name}</p>
                  </div>
                </div>

                <h4 className="font-medium text-card-foreground mb-2">{service.title}</h4>

                <div className="space-y-2 mb-4 text-sm text-muted-foreground">
                  {service.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span>{service.address}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>
                      {service.availability_start} - {service.availability_end}
                    </span>
                  </div>
                </div>

                {/* Cost Breakdown */}
                <div className="bg-muted rounded-lg p-4">
                  <div className="flex justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Base Rate</span>
                    <span className="font-medium">{formatPKR(service.base_rate)}</span>
                  </div>

                  {estimatedCost ? (
                    <>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm text-muted-foreground">
                          Travel ({estimatedCost.distanceKm} km)
                        </span>
                        <span className="text-sm">+{formatPKR(estimatedCost.travelCost)}</span>
                      </div>
                      <div className="border-t border-border pt-2 mt-2">
                        <div className="flex justify-between">
                          <span className="font-medium">Total</span>
                          <span className="font-bold text-primary">
                            {formatPKR(estimatedCost.totalCost)}
                          </span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-warning mt-2">
                      <AlertCircle className="w-4 h-4" />
                      <span>Enable location for cost estimate</span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>

            {/* Booking Form */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="md:col-span-3"
            >
              <div className="card-elevated p-6">
                <h2 className="text-lg font-semibold mb-6">Booking Details</h2>

                {/* Location */}
                <div className="mb-6">
                  <Label className="mb-2 block">Your Location</Label>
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
                      disabled={locationLoading}
                      className="gap-2"
                    >
                      {locationLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <MapPin className="w-4 h-4" />
                      )}
                      Enable Location
                    </Button>
                  )}
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="scheduledDate">Date</Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
                        <Input
                          id="scheduledDate"
                          type="date"
                          className="pl-10"
                          min={new Date().toISOString().split('T')[0]}
                          {...register('scheduledDate')}
                        />
                      </div>
                      {errors.scheduledDate && (
                        <p className="text-sm text-destructive">
                          {errors.scheduledDate.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="scheduledTime">Time</Label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
                        <Input
                          id="scheduledTime"
                          type="time"
                          className="pl-10"
                          {...register('scheduledTime')}
                        />
                      </div>
                      {errors.scheduledTime && (
                        <p className="text-sm text-destructive">
                          {errors.scheduledTime.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address">Your Address</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 text-muted-foreground w-5 h-5" />
                      <Input
                        id="address"
                        placeholder="Enter your full address"
                        className="pl-10"
                        {...register('address')}
                      />
                    </div>
                    {errors.address && (
                      <p className="text-sm text-destructive">{errors.address.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Additional Notes (Optional)</Label>
                    <Textarea
                      id="notes"
                      placeholder="Any special requirements or instructions..."
                      rows={3}
                      {...register('notes')}
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={submitting || !estimatedCost}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Confirming Booking...
                      </>
                    ) : (
                      `Confirm Booking - ${estimatedCost ? formatPKR(estimatedCost.totalCost) : 'Enable Location'}`
                    )}
                  </Button>
                </form>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default BookService;
