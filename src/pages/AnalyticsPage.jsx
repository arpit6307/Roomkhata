import TrendAndAudit from '../components/TrendAndAudit.jsx';

export default function AnalyticsPage({ cycles, activeCycle }) {
  return (
    <div className="rk-page-enter d-flex flex-column gap-4">
      <div>
        <h4 className="mb-0 rk-heading">Trends &amp; Audit Log</h4>
        <small className="rk-muted">
          6-month Rent vs. Grocery comparison and transparent edit accountability
        </small>
      </div>

      <TrendAndAudit cycles={cycles} activeCycle={activeCycle} />
    </div>
  );
}
