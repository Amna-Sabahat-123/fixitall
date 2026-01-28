import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Clock, Phone, Star, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { getCategoryInfo } from '@/lib/categories';
import { formatPKR, calculateDistance, calculateEstimatedCost } from '@/lib/distance';
import { useNavigate } from 'react-router-dom';

interface ServiceCardProps {
  service: {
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
  };
  userLocation?: { latitude: number; longitude: number } | null;
  index: number;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  userLocation,
  index,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const categoryInfo = getCategoryInfo(service.category);
  const Icon = categoryInfo.icon;

  // Calculate distance and estimated cost if user location is available
  const distanceInfo = userLocation
    ? (() => {
        const distance = calculateDistance(
          userLocation.latitude,
          userLocation.longitude,
          Number(service.latitude),
          Number(service.longitude)
        );
        return calculateEstimatedCost(service.base_rate, distance);
      })()
    : null;

  const handleBookNow = () => {
    if (!user) {
      navigate('/login', { state: { from: `/book/${service.id}` } });
      return;
    }
    navigate(`/book/${service.id}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="card-elevated overflow-hidden"
    >
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-xl ${categoryInfo.bgColor} ${categoryInfo.color} flex items-center justify-center`}
            >
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-lg text-card-foreground">
                {service.provider.full_name}
              </h3>
              <Badge variant="secondary" className="mt-1">
                {categoryInfo.name}
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-1 text-warning">
            <Star className="w-4 h-4 fill-current" />
            <span className="text-sm font-medium">4.8</span>
          </div>
        </div>

        {/* Title & Description */}
        <h4 className="font-medium text-card-foreground mb-2">{service.title}</h4>
        {service.description && (
          <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
            {service.description}
          </p>
        )}

        {/* Details */}
        <div className="space-y-2 mb-4">
          {service.address && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="w-4 h-4" />
              <span className="line-clamp-1">{service.address}</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>
              {service.availability_start} - {service.availability_end}
            </span>
          </div>
        </div>

        {/* Pricing */}
        <div className="bg-muted rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Base Rate</span>
            <span className="font-semibold text-card-foreground">
              {formatPKR(service.base_rate)}
            </span>
          </div>

          {user ? (
            distanceInfo ? (
              <>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-sm text-muted-foreground">
                    Travel Cost ({distanceInfo.distanceKm} km)
                  </span>
                  <span className="text-sm text-card-foreground">
                    +{formatPKR(distanceInfo.travelCost)}
                  </span>
                </div>
                <div className="border-t border-border mt-2 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-card-foreground">
                      Estimated Total
                    </span>
                    <span className="font-bold text-lg text-primary">
                      {formatPKR(distanceInfo.totalCost)}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-muted-foreground mt-2">
                Enable location to see estimated total
              </p>
            )
          ) : (
            <div className="flex items-center gap-2 mt-3 text-sm text-muted-foreground">
              <Lock className="w-4 h-4" />
              <span>Login to see estimated cost</span>
            </div>
          )}
        </div>

        {/* Contact & Book */}
        <div className="flex items-center justify-between">
          {user ? (
            <a
              href={`tel:${service.provider.phone}`}
              className="flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <Phone className="w-4 h-4" />
              {service.provider.phone || 'No phone'}
            </a>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Lock className="w-4 h-4" />
              Login to view contact
            </div>
          )}
          <Button size="sm" onClick={handleBookNow}>
            Book Now
          </Button>
        </div>
      </div>
    </motion.div>
  );
};
