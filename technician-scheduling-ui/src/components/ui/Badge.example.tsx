import { Badge } from './Badge';

/**
 * Example usage of the Badge component
 * This file demonstrates all three variants of the Badge component
 */
export const BadgeExample = () => {
  return (
    <div className="p-8 space-y-4">
      <h2 className="text-lg font-semibold mb-4">Badge Component Examples</h2>
      
      <div className="space-y-2">
        <div className="flex items-center gap-4">
          <span className="w-24 text-sm text-gray-600">Green:</span>
          <Badge variant="green">Available</Badge>
        </div>
        
        <div className="flex items-center gap-4">
          <span className="w-24 text-sm text-gray-600">Blue:</span>
          <Badge variant="blue">Assigned</Badge>
        </div>
        
        <div className="flex items-center gap-4">
          <span className="w-24 text-sm text-gray-600">Orange:</span>
          <Badge variant="orange">On Leave</Badge>
        </div>
      </div>
    </div>
  );
};
