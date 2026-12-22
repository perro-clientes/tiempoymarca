// Tipos de la base, con la forma que genera `supabase gen types typescript`.
// Para regenerarlos: npx supabase gen types typescript --project-id <ref> > lib/supabase/database.types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      leads: {
        Row: {
          id: string;
          created_at: string;
          nombre: string;
          whatsapp: string;
          email: string;
          interes: string;
          nivel: string | null;
          objetivo: string | null;
          acepta_terminos: boolean;
          source: string;
          status: string;
        };
        Insert: {
          id?: string;
          created_at?: string;
          nombre: string;
          whatsapp: string;
          email: string;
          interes: string;
          nivel?: string | null;
          objetivo?: string | null;
          acepta_terminos: boolean;
          source?: string;
          status?: string;
        };
        Update: {
          id?: string;
          created_at?: string;
          nombre?: string;
          whatsapp?: string;
          email?: string;
          interes?: string;
          nivel?: string | null;
          objetivo?: string | null;
          acepta_terminos?: boolean;
          source?: string;
          status?: string;
        };
        Relationships: [];
      };
      profes: {
        Row: {
          id: string;
          email: string | null;
          nombre: string | null;
          apellido: string | null;
          es_admin: boolean;
          activo: boolean;
          avatar_path: string | null;
          invitacion_pendiente: boolean;
          invitado_at: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          nombre?: string | null;
          apellido?: string | null;
          es_admin?: boolean;
          activo?: boolean;
          avatar_path?: string | null;
          invitacion_pendiente?: boolean;
          invitado_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          nombre?: string | null;
          apellido?: string | null;
          es_admin?: boolean;
          activo?: boolean;
          avatar_path?: string | null;
          invitacion_pendiente?: boolean;
          invitado_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      es_profe_activo: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Insert"];
