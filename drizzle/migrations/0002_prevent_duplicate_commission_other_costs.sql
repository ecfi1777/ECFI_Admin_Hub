CREATE UNIQUE INDEX project_other_costs_single_other ON public.project_other_costs (organization_id, project_id, pl_section) WHERE description = 'Other';

CREATE OR REPLACE FUNCTION public.save_commission_other_cost(p_organization_id uuid, p_project_id uuid, p_amount numeric)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_count integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.user_has_manage_access(auth.uid(), p_organization_id) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;
  IF p_amount IS NULL OR p_amount::text IN ('NaN', 'Infinity', '-Infinity') THEN
    RAISE EXCEPTION 'Invalid amount' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_organization_id::text || ':' || p_project_id::text || ':commission-other', 0));
  PERFORM 1 FROM public.projects WHERE id = p_project_id AND organization_id = p_organization_id AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Project not found' USING ERRCODE = '42501';
  END IF;
  SELECT count(*) INTO v_count FROM public.project_other_costs WHERE organization_id = p_organization_id AND project_id = p_project_id AND pl_section = 'footings_walls';
  IF v_count > 1 THEN
    RAISE EXCEPTION 'Edit itemized costs in project details' USING ERRCODE = 'P0001';
  ELSIF v_count = 1 THEN
    SELECT id INTO v_id FROM public.project_other_costs WHERE organization_id = p_organization_id AND project_id = p_project_id AND pl_section = 'footings_walls';
    UPDATE public.project_other_costs SET amount = p_amount, updated_at = now() WHERE id = v_id AND organization_id = p_organization_id;
  ELSE
    INSERT INTO public.project_other_costs (organization_id, project_id, pl_section, description, amount, display_order)
    VALUES (p_organization_id, p_project_id, 'footings_walls', 'Other', p_amount, 0)
    ON CONFLICT (organization_id, project_id, pl_section) WHERE description = 'Other'
    DO UPDATE SET amount = EXCLUDED.amount, updated_at = now()
    RETURNING id INTO v_id;
  END IF;
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.save_commission_other_cost(uuid, uuid, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_commission_other_cost(uuid, uuid, numeric) TO authenticated;