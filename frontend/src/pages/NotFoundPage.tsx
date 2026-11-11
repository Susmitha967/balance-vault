import React from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, ArrowLeft } from 'lucide-react';
import { Button } from '../components/Button.js';
import { Card } from '../components/Card.js';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="max-w-md mx-auto pt-16 text-center">
      <Card className="p-8">
        <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center text-slate-400 mx-auto mb-4">
          <HelpCircle className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-100">404 — Page Not Found</h1>
        <p className="text-xs text-slate-400 mt-2 leading-relaxed">
          The requested page or endpoint could not be found on BalanceVault.
        </p>
        <div className="mt-6">
          <Link to="/">
            <Button size="sm" variant="secondary" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Return Home
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
};

