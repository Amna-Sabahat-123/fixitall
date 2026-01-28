import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { CategoryInfo } from '@/lib/categories';

interface CategoryCardProps {
  category: CategoryInfo;
  index: number;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({ category, index }) => {
  const Icon = category.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Link
        to={`/services?category=${category.id}`}
        className="block card-elevated p-6 text-center group"
      >
        <div
          className={`w-16 h-16 rounded-2xl ${category.bgColor} ${category.color} flex items-center justify-center mx-auto mb-4 transition-transform group-hover:scale-110`}
        >
          <Icon className="w-8 h-8" />
        </div>
        <h3 className="font-display font-semibold text-lg mb-2 text-card-foreground">
          {category.name}
        </h3>
        <p className="text-sm text-muted-foreground line-clamp-2">
          {category.description}
        </p>
      </Link>
    </motion.div>
  );
};
