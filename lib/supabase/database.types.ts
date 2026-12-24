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
      alumnos: {
        Row: {
          id: string;
          nombre: string;
          apellido: string;
          whatsapp: string | null;
          email: string | null;
          fecha_nacimiento: string | null;
          empezo_el: string | null;
          modalidad: Database["public"]["Enums"]["alumno_modalidad"] | null;
          estado: Database["public"]["Enums"]["alumno_estado"];
          dias: number[];
          objetivo: string | null;
          fecha_objetivo: string | null;
          experiencia: string | null;
          km_semanales: number | null;
          lesiones: string | null;
          notas_equipo: string | null;
          creado_por: string | null;
          origen: string;
          referido_por: string | null;
          acepto_privacidad_at: string | null;
          veces_por_semana: number | null;
          mejores_marcas: Json;
          registro: string[];
          registro_detalle: string | null;
          lugar_tipo: string[];
          lugar: string | null;
          lugar_medido: string | null;
          apto_medico: string | null;
          apto_medico_archivo: string | null;
          plan_codigo: string | null;
          mensaje: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          apellido: string;
          whatsapp?: string | null;
          email?: string | null;
          fecha_nacimiento?: string | null;
          empezo_el?: string | null;
          modalidad?: Database["public"]["Enums"]["alumno_modalidad"] | null;
          estado?: Database["public"]["Enums"]["alumno_estado"];
          dias?: number[];
          objetivo?: string | null;
          fecha_objetivo?: string | null;
          experiencia?: string | null;
          km_semanales?: number | null;
          lesiones?: string | null;
          notas_equipo?: string | null;
          creado_por?: string | null;
          origen?: string;
          referido_por?: string | null;
          acepto_privacidad_at?: string | null;
          veces_por_semana?: number | null;
          mejores_marcas?: Json;
          registro?: string[];
          registro_detalle?: string | null;
          lugar_tipo?: string[];
          lugar?: string | null;
          lugar_medido?: string | null;
          apto_medico?: string | null;
          apto_medico_archivo?: string | null;
          plan_codigo?: string | null;
          mensaje?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          nombre?: string;
          apellido?: string;
          whatsapp?: string | null;
          email?: string | null;
          fecha_nacimiento?: string | null;
          empezo_el?: string | null;
          modalidad?: Database["public"]["Enums"]["alumno_modalidad"] | null;
          estado?: Database["public"]["Enums"]["alumno_estado"];
          dias?: number[];
          objetivo?: string | null;
          fecha_objetivo?: string | null;
          experiencia?: string | null;
          km_semanales?: number | null;
          lesiones?: string | null;
          notas_equipo?: string | null;
          creado_por?: string | null;
          origen?: string;
          referido_por?: string | null;
          acepto_privacidad_at?: string | null;
          veces_por_semana?: number | null;
          mejores_marcas?: Json;
          registro?: string[];
          registro_detalle?: string | null;
          lugar_tipo?: string[];
          lugar?: string | null;
          lugar_medido?: string | null;
          apto_medico?: string | null;
          apto_medico_archivo?: string | null;
          plan_codigo?: string | null;
          mensaje?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      alumno_profes: {
        Row: {
          alumno_id: string;
          profe_id: string;
          created_at: string;
        };
        Insert: {
          alumno_id: string;
          profe_id: string;
          created_at?: string;
        };
        Update: {
          alumno_id?: string;
          profe_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "alumno_profes_alumno_id_fkey";
            columns: ["alumno_id"];
            isOneToOne: false;
            referencedRelation: "alumnos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "alumno_profes_profe_id_fkey";
            columns: ["profe_id"];
            isOneToOne: false;
            referencedRelation: "profes";
            referencedColumns: ["id"];
          },
        ];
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
          link_codigo: string | null;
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
          link_codigo?: string | null;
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
          link_codigo?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      planes: {
        Row: {
          id: string;
          alumno_id: string;
          creado_por: string | null;
          nombre: string;
          desde: string;
          dias_modo: string;
          semanas: Json;
          estado: string;
          enviado_at: string | null;
          plantilla_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          alumno_id: string;
          creado_por?: string | null;
          nombre: string;
          desde: string;
          dias_modo?: string;
          semanas?: Json;
          estado?: string;
          enviado_at?: string | null;
          plantilla_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          nombre?: string;
          desde?: string;
          dias_modo?: string;
          semanas?: Json;
          estado?: string;
          enviado_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "planes_alumno_id_fkey";
            columns: ["alumno_id"];
            isOneToOne: false;
            referencedRelation: "alumnos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "planes_creado_por_fkey";
            columns: ["creado_por"];
            isOneToOne: false;
            referencedRelation: "profes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "planes_plantilla_id_fkey";
            columns: ["plantilla_id"];
            isOneToOne: false;
            referencedRelation: "plantillas";
            referencedColumns: ["id"];
          },
        ];
      };
      plantillas: {
        Row: {
          id: string;
          nombre: string;
          descripcion: string;
          dias_modo: string;
          semanas: Json;
          creado_por: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          descripcion?: string;
          dias_modo?: string;
          semanas?: Json;
          creado_por?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          nombre?: string;
          descripcion?: string;
          dias_modo?: string;
          semanas?: Json;
        };
        Relationships: [
          {
            foreignKeyName: "plantillas_creado_por_fkey";
            columns: ["creado_por"];
            isOneToOne: false;
            referencedRelation: "profes";
            referencedColumns: ["id"];
          },
        ];
      };
      guias: {
        Row: {
          id: string;
          titulo: string;
          contenido: string;
          orden: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          titulo: string;
          contenido?: string;
          orden?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          titulo?: string;
          contenido?: string;
          orden?: number;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      es_profe_activo: { Args: Record<string, never>; Returns: boolean };
      es_admin_activo: { Args: Record<string, never>; Returns: boolean };
      es_profe_del_alumno: { Args: { alumno: string }; Returns: boolean };
    };
    Enums: {
      alumno_modalidad: "distancia" | "presencial";
      alumno_estado: "nuevo" | "en_contacto" | "activo" | "pausado" | "baja" | "descartado";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Insert"];
