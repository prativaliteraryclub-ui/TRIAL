import { useState } from 'react';
import type { BillingCycle, PlanTier, UserProfile } from '../types/sheetcraft';
import { PricingSection } from '../components/ui/pricing';
import { SHEETCRAFT_PRICING_PLANS } from './AuthPage';
import { getUserPlanFromCloud } from '../lib/firebase';

interface PricingPageProps {
  user: UserProfile;
  onOpenSupport: () => void;
  onOpenPrivacy: () => void;
  onPlanChecked: (plan: 'free' | 'premium') => void;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function PricingPage({
  user,
  onOpenSupport,
  onOpenPrivacy,
  onPlanChecked,
  onToast,
}: PricingPageProps) {
  const [restoring, setRestoring] = useState(false);

  const handleRestore = async () => {
    setRestoring(true);
    try {
      const plan = await getUserPlanFromCloud(user.uid);
      onPlanChecked(plan);
      onToast(
        'info',
        'Cloud plan verified',
        plan === 'premium' ? 'Your Premium plan is active.' : 'Your account is currently on the Free USD plan.'
      );
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      <PricingSection
        plans={SHEETCRAFT_PRICING_PLANS}
        title="Plans & Pricing"
        description="Transparent USD pricing. Your Free workspace remains active with no external checkout redirects."
        currentPlan={user.plan}
        onSelectPlan={(plan: PlanTier, cycle: BillingCycle) => {
          if (plan === 'free') {
            onToast('info', 'Free plan active', 'Up to 3 saved cloud workbook projects included.');
          } else {
            onToast(
              'info',
              `Premium (${cycle === 'yearly' ? '$1.06/mo billed yearly' : '$1.33/mo ≈ NPR 199'})`,
              'In-app billing is managed inside SheetCraft without external payment gateways. Your Free workspace remains active.'
            );
          }
        }}
        onRestorePurchases={handleRestore}
        restoring={restoring}
        onOpenSupport={onOpenSupport}
        onOpenPrivacy={onOpenPrivacy}
      />

      <div className="rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] overflow-x-auto sc-scroll">
        <table className="w-full min-w-[480px] sc-type-body text-left">
          <thead className="bg-[var(--sc-bg-subtle)] border-b border-[var(--sc-border)]">
            <tr>
              <th className="px-6 py-4 sc-type-caption font-semibold text-[var(--sc-text)]">Feature</th>
              <th className="px-6 py-4 sc-type-caption font-semibold text-[var(--sc-text)]">Free ($0/mo)</th>
              <th className="px-6 py-4 sc-type-caption font-semibold text-[#C65D38] dark:text-[#D4724F]">Premium ($1.06/mo yearly)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--sc-border)] sc-type-caption sm:sc-type-body">
            {[
              ['Saved cloud workbook projects', 'Up to 3', 'Unlimited'],
              ['Linked worksheets per workbook', 'Up to 4', 'Up to 8'],
              ['Data Bump auto-organizing', 'Standard', 'Unlimited priority'],
              ['Peer-to-peer @username sharing', 'View & receive', 'Unlimited send & receive'],
              ['Export formats', '.xlsx & .csv', '.xlsx & .csv'],
            ].map(([feat, freeVal, proVal]) => (
              <tr key={feat}>
                <td className="px-6 py-4 text-[var(--sc-text)] font-medium">{feat}</td>
                <td className="px-6 py-4 text-[var(--sc-text-muted)]">{freeVal}</td>
                <td className="px-6 py-4 text-[var(--sc-text)] font-semibold">{proVal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
