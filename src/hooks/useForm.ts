import { useState } from 'react';

export function useForm<T extends Record<string, string>>(
  initial: T,
  validate: (v: T) => Partial<Record<keyof T, string>>
) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});

  const setValue = (key: keyof T) => (text: string) => {
    setValues((prev) => ({ ...prev, [key]: text }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined })); // clear error while typing
  };

  const submit = async (onValid: (v: T) => Promise<void>) => {
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length === 0) await onValid(values);
  };

  return { values, errors, setValue, submit };
}