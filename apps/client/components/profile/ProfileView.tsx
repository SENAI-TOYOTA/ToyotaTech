"use client";

import { Check, Lock, LogOut } from "lucide-react";
import { useState, type FormEvent } from "react";

import PageHeader from "@/components/layout/PageHeader";
import {
  Badge,
  Button,
  Card,
  FormMessage,
  TextInput,
} from "@/components/ui";
import { signOutAction } from "@/lib/auth/actions";
import { getInitials } from "@/lib/auth/session";
import {
  logout,
  setCredentials,
  useAppDispatch,
  useAppSelector,
  useGetProfileQuery,
  useUpdateProfileMutation,
} from "@/store";
import { HAS_CONFIGURED_API_URL } from "@/store/api";

const DEMO_FALLBACK_BIRTH_DATE = "14/08/1992";
const DEMO_FALLBACK_CPF = "38249102840";

function formatCpf(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  return digits
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

function formatBirthDate(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return digits
    .replace(/^(\d{2})(\d)/, "$1/$2")
    .replace(/^(\d{2})\/(\d{2})(\d)/, "$1/$2/$3");
}

function extractProfileError(error: unknown): string {
  if (error && typeof error === "object") {
    const maybe = error as { data?: { message?: string } };
    if (maybe.data?.message) {
      return maybe.data.message;
    }
  }
  return "Não foi possível atualizar seu perfil. Tente novamente.";
}

export interface ProfileViewProps {
  initialEmail: string;
  initialName: string;
}

export default function ProfileView({
  initialEmail,
  initialName,
}: ProfileViewProps) {
  const dispatch = useAppDispatch();
  const authState = useAppSelector((state) => state.auth);
  const { data: profileData } = useGetProfileQuery();
  const [updateProfile, { isLoading: isMutating }] = useUpdateProfileMutation();

  const email = authState.user?.email || initialEmail;
  const [editedFullName, setEditedFullName] = useState<string | null>(null);
  const [editedBirthDate, setEditedBirthDate] = useState<string | null>(null);
  const [editedCpf, setEditedCpf] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const remoteProfile = profileData?.profile;
  const persistedCpf = (
    remoteProfile?.cpf ||
    authState.user?.profile?.cpf ||
    ""
  ).replace(/\D/g, "");
  const isCpfLocked = HAS_CONFIGURED_API_URL && persistedCpf.length === 11;

  const fullName =
    editedFullName ??
    (remoteProfile?.fullName ||
      authState.user?.profile?.fullName ||
      authState.user?.name ||
      initialName);
  const birthDate =
    editedBirthDate ??
    (remoteProfile?.birthDate ||
      authState.user?.profile?.birthDate ||
      (HAS_CONFIGURED_API_URL ? "" : DEMO_FALLBACK_BIRTH_DATE));
  const rawCpf =
    persistedCpf || (HAS_CONFIGURED_API_URL ? "" : DEMO_FALLBACK_CPF);
  const cpf = isCpfLocked
    ? formatCpf(persistedCpf)
    : (editedCpf ?? formatCpf(rawCpf));

  const setFullName = (value: string) => setEditedFullName(value);
  const setBirthDate = (value: string) => setEditedBirthDate(value);
  const setCpf = (value: string) => {
    if (isCpfLocked) return;
    setEditedCpf(value);
  };

  const isSaving = isMutating;
  const displayName = fullName.trim() || email.split("@")[0] || "Cliente Toyota";

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavedMessage(null);
    setFormError(null);

    if (!fullName.trim()) {
      setFormError("Informe seu nome completo.");
      return;
    }
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(birthDate.trim())) {
      setFormError("Informe uma data de nascimento válida (DD/MM/AAAA).");
      return;
    }

    const cpfDigits = cpf.replace(/\D/g, "");
    if (!isCpfLocked && cpfDigits.length !== 11) {
      setFormError("Informe um CPF válido.");
      return;
    }

    try {
      const payload: { fullName: string; birthDate: string; cpf?: string } = {
        fullName: fullName.trim(),
        birthDate: birthDate.trim(),
      };
      if (!isCpfLocked) {
        payload.cpf = cpfDigits;
      }

      const result = await updateProfile(payload).unwrap();

      setEditedCpf(null);
      dispatch(
        setCredentials({
          token: authState.token ?? `dev-jwt-${btoa(email)}`,
          user: {
            ...(authState.user ?? { email, name: fullName.trim() }),
            email,
            name: result.profile.fullName || fullName.trim(),
            isVerified: true,
            profile: result.profile,
          },
        }),
      );
      setSavedMessage("Seu perfil foi atualizado.");
    } catch (error) {
      setFormError(extractProfileError(error));
    }
  };

  return (
    <div className="flex max-w-[960px] flex-col gap-6">
      <PageHeader
        eyebrow="Conta"
        title="Perfil"
        description="Gerencie seus dados pessoais."
      />

      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex size-15 shrink-0 items-center justify-center rounded-full bg-ink text-xl font-bold tracking-[0.5px] text-white">
            {getInitials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[22px] font-bold text-fg">
              {displayName}
            </h2>
            <p className="truncate text-base text-fg-secondary">{email}</p>
          </div>
          <Badge label="Verificado" tone="success" />
        </div>
      </Card>

      <form onSubmit={handleSave} className="flex flex-col gap-6" noValidate>
        <div className="grid items-start gap-5 wide:grid-cols-2">
          <Card
            title="Dados pessoais"
            subtitle="Usados para vincular sua compra e documentos."
          >
            <div className="flex flex-col gap-4">
              <TextInput
                label="Nome completo"
                placeholder="Seu nome completo"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <TextInput
                label="Data de nascimento"
                placeholder="DD/MM/AAAA"
                inputMode="numeric"
                maxLength={10}
                value={birthDate}
                onChange={(e) =>
                  setBirthDate(formatBirthDate(e.target.value))
                }
              />
              <TextInput
                label="CPF"
                placeholder="000.000.000-00"
                inputMode="numeric"
                maxLength={14}
                value={cpf}
                readOnly={isCpfLocked}
                rightAccessory={
                  isCpfLocked ? (
                    <Lock aria-hidden size={16} className="text-fg-muted" />
                  ) : undefined
                }
                onChange={(e) => setCpf(formatCpf(e.target.value))}
                hint={
                  isCpfLocked
                    ? "CPF já vinculado à sua conta. Por segurança, não pode ser alterado após o vínculo."
                    : "Seu CPF é utilizado para vincular seu pedido e documentos fiscais."
                }
              />
            </div>
          </Card>

          <Card
            title="Dados de acesso"
            subtitle="Dados usados para acessar o ToyotaTech."
          >
            <div className="flex flex-col gap-4">
              <TextInput label="E-mail" value={email} readOnly />
              <TextInput
                label="Senha"
                type="password"
                value="********"
                readOnly
              />
            </div>
          </Card>
        </div>

        <FormMessage message={formError} />
        <FormMessage message={savedMessage} tone="success" />

        <div className="flex flex-col gap-2.5 wide:flex-row wide:justify-end">
          <Button
            type="button"
            variant="danger"
            iconPosition="left"
            icon={<LogOut size={18} strokeWidth={2} />}
            className="wide:w-[220px]"
            onClick={() => {
              dispatch(logout());
              void signOutAction();
            }}
          >
            Sair
          </Button>
          <Button
            type="submit"
            loading={isSaving}
            iconPosition="left"
            icon={<Check size={18} strokeWidth={2.4} />}
            className="wide:w-[220px]"
          >
            {isSaving ? "Salvando..." : "Salvar alterações"}
          </Button>
        </div>
      </form>
    </div>
  );
}

