import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { getCategoryInfo } from '@/lib/categories';
import { formatPKR } from '@/lib/distance';
import {
  Loader2,
  Calendar,
  Clock,
  MapPin,
  Phone,
  User,
  ChevronRight,
} from 'lucide-react';

interface Booking {
  id: string;
  scheduled_date: string;
  scheduled_time: string;
  customer_address: string | null;
  estimated_cost: number;
  distance_km: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  created_at: string;
  service: {
    id: string;
    title: string;
    category: 'plumbing' | 'electrical' | 'home_shifting' | 'construction' | 'solar_panel' | 'labor';
  };
  provider: {
    id: string;
    full_name: string;
    phone: string | null;
  };
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }
    if (profile) {
      if (profile.role === 'provider') {
        navigate('/provider-dashboard');
        return;
      }
      fetchBookings();
    }
  }, [user, profile, authLoading]);

  const fetchBookings = async () => {
    if (!profile) return;

    const { data, error } = await supabase
      .from('bookings')
      .select(`
        id,
        scheduled_date,
        scheduled_time,
        customer_address,
        estimated_cost,
        distance_km,
        status,
        created_at,
        service:services!bookings_service_id_fkey (
          id,
          title,
          category
        ),
        provider:profiles!bookings_provider_id_fkey (
          id,
          full_name,
          phone
        )
      `)
      .eq('customer_id', profile.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching bookings:', error);
    } else {
      setBookings(data as unknown as Booking[]);
    }

    setLoading(false);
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
        <div className="mb-8">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl md:text-3xl font-display font-bold text-foreground mb-2"
          >
            My Bookings
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground"
          >
            Track and manage your service bookings
          </motion.p>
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
            <div>
              <h2 className="text-lg font-semibold text-card-foreground">
                {profile?.full_name}
              </h2>
              <p className="text-sm text-muted-foreground">
                {bookings.length} booking{bookings.length !== 1 ? 's' : ''} total
              </p>
            </div>
          </div>
        </motion.div>

        {/* Bookings List */}
        {bookings.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16"
          >
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              No bookings yet
            </h3>
            <p className="text-muted-foreground mb-6">
              Start by browsing available services
            </p>
            <Button onClick={() => navigate('/services')}>Browse Services</Button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking, index) => {
              const categoryInfo = getCategoryInfo(booking.service.category);
              const Icon = categoryInfo.icon;

              return (
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="card-elevated p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div
                        className={`w-12 h-12 rounded-xl ${categoryInfo.bgColor} ${categoryInfo.color} flex items-center justify-center shrink-0`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-card-foreground truncate">
                            {booking.service.title}
                          </h3>
                          <Badge
                            variant="outline"
                            className={`shrink-0 ${getStatusColor(booking.status)}`}
                          >
                            {booking.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          Provider: {booking.provider.full_name}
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
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {booking.distance_km} km
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-bold text-lg text-primary">
                        {formatPKR(booking.estimated_cost)}
                      </p>
                      {booking.provider.phone && (
                        <a
                          href={`tel:${booking.provider.phone}`}
                          className="flex items-center gap-1 text-sm text-primary hover:underline mt-2"
                        >
                          <Phone className="w-4 h-4" />
                          Call
                        </a>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;
