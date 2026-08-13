import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Joyride, {
  ACTIONS,
  EVENTS,
  STATUS,
  type CallBackProps,
  type Step,
} from 'react-joyride';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';

/**
 * Tutoriel d'onboarding (react-joyride, 3 étapes).
 * Déclenché au premier accès (profiles.onboarded === false) et sur demande
 * depuis les réglages (événement window « noteo:start-tour »).
 * Marque onboarded=true à la fin du tour (terminé ou passé).
 */
export default function Onboarding() {
  const { t } = useI18n();
  const { profile, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [run, setRun] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const startedRef = useRef(false);

  const steps = useMemo<Step[]>(
    () => [
      {
        target: '#ob-add-session',
        title: t('onboarding.step1Title'),
        content: t('onboarding.step1Body'),
        placement: 'bottom',
        disableBeacon: true,
      },
      {
        target: '#ob-add-course',
        title: t('onboarding.step2Title'),
        content: t('onboarding.step2Body'),
        placement: 'bottom',
        disableBeacon: true,
      },
      {
        target: '#ob-stats',
        title: t('onboarding.step3Title'),
        content: t('onboarding.step3Body'),
        placement: 'top',
        disableBeacon: true,
      },
    ],
    [t],
  );

  const startTour = useCallback(() => {
    navigate('/semesters');
    setStepIndex(0);
    window.setTimeout(() => setRun(true), 450);
  }, [navigate]);

  // Premier accès : profil chargé et onboarded === false.
  useEffect(() => {
    if (!profile || profile.onboarded || startedRef.current) return;
    startedRef.current = true;
    startTour();
  }, [profile, startTour]);

  // Relance depuis les réglages.
  useEffect(() => {
    const handler = () => startTour();
    window.addEventListener('noteo:start-tour', handler);
    return () => window.removeEventListener('noteo:start-tour', handler);
  }, [startTour]);

  const handleCallback = useCallback(
    (data: CallBackProps) => {
      const { action, index, status, type } = data;

      // Fin du tour (terminé, passé ou fermé) : marque onboarded.
      if (
        action === ACTIONS.CLOSE ||
        status === STATUS.FINISHED ||
        status === STATUS.SKIPPED
      ) {
        setRun(false);
        if (profile && !profile.onboarded) {
          void updateProfile({ onboarded: true }).catch((err) =>
            console.error('Impossible de marquer l’onboarding terminé', err),
          );
        }
        return;
      }

      // Passage à l'étape suivante : navigue vers la page cible.
      if (type === EVENTS.STEP_AFTER) {
        const next = index + 1;
        if (next < steps.length) {
          setStepIndex(next);
          const routes = ['/semesters', '/courses', '/dashboard'];
          navigate(routes[next] ?? '/dashboard');
        } else {
          setRun(false);
          if (profile && !profile.onboarded) {
            void updateProfile({ onboarded: true }).catch((err) =>
              console.error('Impossible de marquer l’onboarding terminé', err),
            );
          }
        }
      }
    },
    [navigate, profile, steps.length, updateProfile],
  );

  return (
    <Joyride
      run={run}
      stepIndex={stepIndex}
      steps={steps}
      continuous
      showSkipButton
      showProgress={false}
      disableOverlayClose
      hideCloseButton
      spotlightPadding={6}
      floaterProps={{ disableFlip: false }}
      callback={handleCallback}
      locale={{
        back: t('onboarding.back'),
        close: t('onboarding.skip'),
        last: t('onboarding.last'),
        next: t('onboarding.next'),
        skip: t('onboarding.skip'),
      }}
      styles={{
        options: {
          arrowColor: 'rgb(var(--elevated))',
          backgroundColor: 'rgb(var(--elevated))',
          primaryColor: 'rgb(var(--accent))',
          textColor: 'rgb(var(--fg))',
          overlayColor: 'rgba(5, 7, 11, 0.72)',
          zIndex: 1000,
        },
        buttonNext: { borderRadius: 10, fontSize: 13, fontWeight: 600 },
        buttonBack: { borderRadius: 10, fontSize: 13, color: 'rgb(var(--mut))' },
        buttonSkip: { fontSize: 13, color: 'rgb(var(--mut))' },
        tooltipTitle: { fontFamily: '"Space Grotesk", sans-serif' },
        tooltipContent: { fontSize: 13, lineHeight: 1.55, color: 'rgb(var(--mut))' },
      }}
    />
  );
}
