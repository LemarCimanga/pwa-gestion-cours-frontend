"use client";

import { useEffect, useState } from "react";
import {
  BellRing,
  CheckCircle2,
  Cpu,
  Layers,
  RotateCcw,
  Save,
  UserCog,
  Volume2,
  VolumeX,
} from "lucide-react";
import { toast } from "sonner";

import { AppFooter } from "@/components/shared/AppFooter";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { updateStudentSettings } from "@/lib/api/student";

const SETTINGS_STORAGE_KEY = "pwa_gestion_cours_system_settings_v1";

type RingtoneStyle = "chime" | "pulse" | "classic" | "silent";

interface SystemSettingsState {
  soundEnabled: boolean;
  ringtone: RingtoneStyle;
  volumeLevel: number;
  visualAlerts: boolean;
  compactTables: boolean;
}

const DEFAULT_SETTINGS: SystemSettingsState = {
  soundEnabled: true,
  ringtone: "chime",
  volumeLevel: 70,
  visualAlerts: true,
  compactTables: false,
};

function playNotificationPreview(ringtone: RingtoneStyle, volumePercent: number) {
  if (
    ringtone === "silent" ||
    volumePercent <= 0 ||
    typeof window === "undefined"
  ) {
    return;
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;

  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  const now = ctx.currentTime;
  const peakGain = Math.min(0.25, Math.max(0.01, (volumePercent / 100) * 0.2));

  const playTone = (freq: number, start: number, duration: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = ringtone === "classic" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(peakGain, start);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  };

  if (ringtone === "chime") {
    playTone(587.33, now, 0.16);
    playTone(880, now + 0.16, 0.26);
  } else if (ringtone === "pulse") {
    playTone(660, now, 0.12);
    playTone(660, now + 0.18, 0.12);
  } else {
    playTone(523.25, now, 0.3);
  }

  setTimeout(() => {
    ctx.close().catch(() => {});
  }, 850);
}

export default function StudentSettingsPage() {
  const [settings, setSettings] = useState<SystemSettingsState>(DEFAULT_SETTINGS);
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SystemSettingsState>;
      setSettings((prev) => ({
        soundEnabled:
          typeof parsed.soundEnabled === "boolean"
            ? parsed.soundEnabled
            : prev.soundEnabled,
        ringtone:
          parsed.ringtone === "chime" ||
          parsed.ringtone === "pulse" ||
          parsed.ringtone === "classic" ||
          parsed.ringtone === "silent"
            ? parsed.ringtone
            : prev.ringtone,
        volumeLevel:
          typeof parsed.volumeLevel === "number"
            ? Math.min(100, Math.max(0, parsed.volumeLevel))
            : prev.volumeLevel,
        visualAlerts:
          typeof parsed.visualAlerts === "boolean"
            ? parsed.visualAlerts
            : prev.visualAlerts,
        compactTables:
          typeof parsed.compactTables === "boolean"
            ? parsed.compactTables
            : prev.compactTables,
      }));
    } catch {
      // Lecture locale ignorée si indisponible
    }
  }, []);

  const handleTestRingtone = () => {
    if (!settings.soundEnabled || settings.ringtone === "silent") {
      toast.info(
        "Activez la sonnerie et choisissez un carillon pour tester le son.",
      );
      return;
    }
    playNotificationPreview(settings.ringtone, settings.volumeLevel);
    toast.success("Sonnerie de notification testée.");
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify(DEFAULT_SETTINGS),
    );
    setSavedSnapshot(true);
    toast.info("Paramètres réinitialisés aux valeurs par défaut.");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      if (email.trim() || telephone.trim()) {
        await updateStudentSettings({
          email: email.trim() || undefined,
          telephone: telephone.trim() || undefined,
        }).catch(() => {});
      }
      setSavedSnapshot(true);
      toast.success("Paramètres enregistrés — Version 1.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Paramètres du système"
        description="Configurez la sonnerie de notification, vos coordonnées, les préférences d'affichage et consultez la Version 1."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <form onSubmit={handleSave} className="space-y-6">
            <Card className="border-border/80 shadow-xs">
              <CardHeader className="border-b border-border/60 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <BellRing className="h-4 w-4 text-primary" />
                    Sonnerie et alertes de notification
                  </CardTitle>
                  <Badge variant={settings.soundEnabled ? "success" : "outline"}>
                    {settings.soundEnabled ? "Son actif" : "Son coupé"}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-5 pt-5">
                <div className="flex items-center justify-between gap-4 rounded-lg border border-border/70 bg-background/60 p-4">
                  <div className="flex items-start gap-3">
                    {settings.soundEnabled ? (
                      <Volume2 className="mt-0.5 h-4 w-4 text-primary" />
                    ) : (
                      <VolumeX className="mt-0.5 h-4 w-4 text-muted" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Activer la sonnerie de notification
                      </p>
                      <p className="text-xs text-muted">
                        Joue un signal sonore lors des nouvelles alertes, cotes ou messages.
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    aria-label="Activer la sonnerie de notification"
                    checked={settings.soundEnabled}
                    onChange={(e) => {
                      setSavedSnapshot(false);
                      setSettings((prev) => ({
                        ...prev,
                        soundEnabled: e.target.checked,
                      }));
                    }}
                    className="h-4 w-4 cursor-pointer accent-primary"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-12">
                  <div className="space-y-2 sm:col-span-8">
                    <Label htmlFor="student-ringtone">
                      Choix de la sonnerie de notification
                    </Label>
                    <Select
                      id="student-ringtone"
                      value={settings.ringtone}
                      disabled={!settings.soundEnabled}
                      onChange={(e) => {
                        setSavedSnapshot(false);
                        setSettings((prev) => ({
                          ...prev,
                          ringtone: e.target.value as RingtoneStyle,
                        }));
                      }}
                    >
                      <option value="chime">Carillon académique (Chime)</option>
                      <option value="pulse">Double impulsion (Pulse)</option>
                      <option value="classic">Tonalité classique</option>
                      <option value="silent">Silencieux</option>
                    </Select>
                  </div>

                  <div className="flex items-end sm:col-span-4">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      disabled={!settings.soundEnabled}
                      onClick={handleTestRingtone}
                    >
                      <Volume2 className="mr-1.5 h-4 w-4" />
                      Écouter
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <Label htmlFor="student-ringtone-volume">
                      Niveau sonore de la sonnerie
                    </Label>
                    <span className="font-mono font-medium text-foreground">
                      {settings.soundEnabled ? `${settings.volumeLevel}%` : "0%"}
                    </span>
                  </div>
                  <input
                    id="student-ringtone-volume"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    disabled={!settings.soundEnabled}
                    value={settings.volumeLevel}
                    onChange={(e) => {
                      setSavedSnapshot(false);
                      setSettings((prev) => ({
                        ...prev,
                        volumeLevel: Number(e.target.value),
                      }));
                    }}
                    className="w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/80 shadow-xs">
              <CardHeader className="border-b border-border/60 pb-4">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <UserCog className="h-4 w-4 text-primary" />
                  Coordonnées étudiant
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="st-email">Adresse e-mail</Label>
                    <Input
                      id="st-email"
                      type="email"
                      placeholder="etudiant@exemple.cd"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="st-tel">Téléphone</Label>
                    <Input
                      id="st-tel"
                      type="tel"
                      placeholder="+243 ..."
                      value={telephone}
                      onChange={(e) => setTelephone(e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/80 shadow-xs">
              <CardHeader className="border-b border-border/60 pb-4">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <Layers className="h-4 w-4 text-accent" />
                  Préférences d&apos;affichage
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-4 pt-5">
                <div className="flex items-center justify-between gap-4 rounded-lg border border-border/70 bg-background/60 p-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Alertes visuelles sur l&apos;interface
                    </p>
                    <p className="text-xs text-muted">
                      Affiche les badges et notifications instantanées à l&apos;écran.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    aria-label="Alertes visuelles sur l'interface"
                    checked={settings.visualAlerts}
                    onChange={(e) => {
                      setSavedSnapshot(false);
                      setSettings((prev) => ({
                        ...prev,
                        visualAlerts: e.target.checked,
                      }));
                    }}
                    className="h-4 w-4 cursor-pointer accent-primary"
                  />
                </div>

                <div className="flex items-center justify-between gap-4 rounded-lg border border-border/70 bg-background/60 p-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Densité compacte des tableaux
                    </p>
                    <p className="text-xs text-muted">
                      Optimise l&apos;espace vertical pour les listes de cours, présences et cotes.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    aria-label="Densité compacte des tableaux"
                    checked={settings.compactTables}
                    onChange={(e) => {
                      setSavedSnapshot(false);
                      setSettings((prev) => ({
                        ...prev,
                        compactTables: e.target.checked,
                      }));
                    }}
                    className="h-4 w-4 cursor-pointer accent-primary"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Button type="button" variant="ghost" onClick={handleReset}>
                    <RotateCcw className="mr-1.5 h-4 w-4" />
                    Réinitialiser
                  </Button>

                  <Button type="submit" variant="primary" disabled={saving}>
                    <Save className="mr-1.5 h-4 w-4" />
                    Enregistrer les paramètres
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <Card className="border-border/80 shadow-xs">
            <CardHeader className="border-b border-border/60 pb-4">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <Cpu className="h-4 w-4 text-primary" />
                  Informations de version
                </CardTitle>
                <Badge variant="primary">Version 1</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 pt-5 text-sm">
              <div className="flex justify-between border-b border-border/60 pb-2.5">
                <span className="text-muted">Version actuelle</span>
                <span className="font-mono font-semibold text-foreground">
                  Version 1 (v1.0.0)
                </span>
              </div>
              <div className="flex justify-between border-b border-border/60 pb-2.5">
                <span className="text-muted">API</span>
                <span className="font-mono text-xs text-foreground">v1.3</span>
              </div>
              <div className="flex justify-between border-b border-border/60 pb-2.5">
                <span className="text-muted">Année</span>
                <span className="font-mono text-foreground">2026</span>
              </div>
              <div className="space-y-1 pt-2 text-xs text-muted">
                <p className="font-semibold text-foreground">
                  Lemar Cimanga Mbuyamba (mr22)
                </p>
                <p className="font-mono">jeanlemar132@gmail.com</p>
                <p className="font-mono">+243 841563922 / +243818020069</p>
              </div>

              {savedSnapshot && (
                <div className="mt-3 flex items-center gap-2 rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-foreground">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" />
                  <span>Préférences enregistrées en local.</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AppFooter />
    </div>
  );
}