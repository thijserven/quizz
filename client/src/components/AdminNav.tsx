import { useI18n } from '../i18n';
import CreatorNavBar from './CreatorNavBar';

export default function AdminNav() {
  const { t } = useI18n();
  return (
    <CreatorNavBar basePath="/admin" loginPath="/login" showUsers playLabel={t('Player View ↗')} />
  );
}
