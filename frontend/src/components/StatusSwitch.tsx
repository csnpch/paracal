import type { ComponentProps } from 'react';
import { Switch } from './ui/switch';

/** On/off switch for notification settings: green when on. */
export function StatusSwitch(props: Omit<ComponentProps<typeof Switch>, 'className'>) {
  return <Switch {...props} className="data-[state=checked]:bg-green-500" />;
}
