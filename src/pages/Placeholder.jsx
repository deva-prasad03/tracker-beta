import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function Placeholder({ title, subtitle, icon }) {
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <EmptyState icon={icon} title={`${title} coming soon`} description="This section is built in a later phase." />
    </>
  );
}
