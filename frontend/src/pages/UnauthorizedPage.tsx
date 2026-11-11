import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Button } from '../components/Button.js';
import { Card } from '../components/Card.js';

export const UnauthorizedPage: React.FC = () => {
  return (
    <div className="max-w-md mx-auto pt-16 text-center">
      <Card className="border-rose-500/30 p-8">
        <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/30 rounded-full flex items-center justify-center text-rose-400 mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-100">403 — Access Forbidden</h1>
        <p className="text-xs text-slate-400 mt-2 leading-relaxed">
          You do not have the required role or authorization to access this administrative resource. This event has been logged to the security audit trail.
        </p>
        <div className="mt-6">
          <Link to="/dashboard">
            <Button size="sm" variant="secondary" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Return to Dashboard
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
};

