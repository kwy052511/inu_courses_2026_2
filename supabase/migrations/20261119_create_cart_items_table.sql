-- 1. cart_items 테이블 생성
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  course_id INT8 NOT NULL REFERENCES public.courses("순번") ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT cart_items_user_course_unique UNIQUE (user_id, course_id)
);

-- 2. AGENTS.md 규칙: anon, authenticated 역할에 명시적인 GRANT 부여
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cart_items TO anon, authenticated;

-- 3. RLS 활성화
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

-- 4. RLS 정책: 인증된 유저(authenticated)가 본인 데이터(auth.uid() = user_id)만 SELECT, INSERT, DELETE 가능
DROP POLICY IF EXISTS "Authenticated users can select own cart items" ON public.cart_items;
CREATE POLICY "Authenticated users can select own cart items"
  ON public.cart_items
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can insert own cart items" ON public.cart_items;
CREATE POLICY "Authenticated users can insert own cart items"
  ON public.cart_items
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can delete own cart items" ON public.cart_items;
CREATE POLICY "Authenticated users can delete own cart items"
  ON public.cart_items
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
