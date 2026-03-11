import React from 'react';

export const SkeletonLoader: React.FC<{ className?: string }> = ({ className }) => (
  <div className={`animate-pulse bg-gray-200 dark:bg-gray-800 rounded-2xl ${className}`}></div>
);

export const DashboardSkeleton = () => (
  <div className="p-4 space-y-6">
    <div className="flex justify-between items-center">
      <SkeletonLoader className="w-32 h-8" />
      <SkeletonLoader className="w-10 h-10 rounded-full" />
    </div>
    <SkeletonLoader className="w-full h-48 rounded-[2.5rem]" />
    <div className="grid grid-cols-4 gap-3">
      {[1,2,3,4].map(i => <SkeletonLoader key={i} className="h-20" />)}
    </div>
    <div className="space-y-3">
      {[1,2,3].map(i => <SkeletonLoader key={i} className="w-full h-24" />)}
    </div>
  </div>
);
