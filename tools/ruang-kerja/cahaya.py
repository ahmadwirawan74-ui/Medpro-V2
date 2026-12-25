# lima keadaan cahaya
RAS=1.08
def siapkan(W,smp):
    S.render.engine='CYCLES'; S.render.resolution_x=W; S.render.resolution_y=int(round(W/RAS)); S.render.film_transparent=True; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
    c=S.cycles; c.samples=smp; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.diffuse_bounces=3; c.glossy_bounces=2; c.transparent_max_bounces=6; c.sample_clamp_indirect=4
    S.view_settings.view_transform='Khronos PBR Neutral'; S.view_settings.look='None'; S.render.threads_mode='AUTO'; S.render.use_persistent_data=True
    cam.ortho_scale=7.86; 
    if not S.world: S.world=bpy.data.worlds.new('w')
    S.world.use_nodes=True
LP=[]
def hapusCahaya():
    for o in LP: bpy.data.objects.remove(o)
    LP.clear()
def sinar(dari,w,kuat,sudut):
    l=bpy.data.lights.new('s','SUN'); l.energy=kuat; l.color=hx(w); l.angle=math.radians(sudut); o=bpy.data.objects.new('s',l); S.collection.objects.link(o); o.rotation_euler=(-Vector(dari)).to_track_quat('-Z','Y').to_euler(); LP.append(o)
def bidang(p,ke,w,kuat,uk):
    l=bpy.data.lights.new('a','AREA'); l.energy=kuat; l.color=hx(w); l.size=uk; o=bpy.data.objects.new('a',l); S.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector(ke)-Vector(p)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; LP.append(o)
def dunia(w,k):
    b=S.world.node_tree.nodes.get('Background') or S.world.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=(*hx(w),1); b.inputs[1].default_value=k
def cahaya(n):
    hapusCahaya(); T=(2.6,-2.2,.6)
    if n=='siang': dunia('#dfeaff',.92); sinar((-1.0,-.18,1.25),'#fff4dc',5.2,1.6); bidang((6.5,-7.5,7),T,'#ffffff',520,6); 
    elif n=='pagi': dunia('#dfe3ff',.72); sinar((-1.0,-.42,.74),'#ffcf8a',6.6,1.4); bidang((6.5,-7.5,6),T,'#ffe9cf',400,6)
    elif n=='sore': dunia('#c9b8f2',.52); sinar((-1.0,.12,.52),'#ff8b45',7.6,1.4); bidang((6.5,-7.5,6),T,'#ffc7a8',330,6)
    elif n=='mendung': dunia('#c8d4e6',.98); bidang((-3,-1.8,3.4),T,'#d5e2f5',330,3); bidang((6.5,-7.5,7),T,'#dfe7f5',260,7)
    elif n=='malam': dunia('#3a4f96',.62); sinar((-1.0,-.3,1.0),'#a9c2ff',1.9,2); bidang((6.5,-7.5,7),T,'#7f93e6',200,7)
    elif n=='lampu': 
        dunia('#000000',0); l=bpy.data.lights.new('l','SPOT'); l.energy=150; l.color=hx('#ffcf87'); l.spot_size=math.radians(118); l.spot_blend=.55; l.shadow_soft_size=.05; o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=BOHLAM; o.rotation_euler=D_LAMPU.to_track_quat('-Z','Y').to_euler(); LP.append(o)
        l=bpy.data.lights.new('l2','POINT'); l.energy=26; l.color=hx('#ffc87a'); l.shadow_soft_size=.12; o=bpy.data.objects.new('l2',l); S.collection.objects.link(o); o.location=tuple(Vector(BOHLAM)+D_LAMPU*.1); LP.append(o)
        # cahaya layar laptop, kebiruan
        q=sum((Vector(p) for p in LAYAR),Vector())/4; l=bpy.data.lights.new('l3','AREA'); l.energy=11; l.color=hx('#86b4ff'); l.size=.8; o=bpy.data.objects.new('l3',l); S.collection.objects.link(o); o.location=tuple(q+Vector((0,-.06,.02))); o.rotation_euler=Vector((0,-1,.1)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; LP.append(o)
    for m in bpy.data.materials:
        if m.name.startswith('bohlam'): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=(9 if n=='lampu' else 0); m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(*hx('#fff0c4'),1)
        if m.name.startswith('layarhp'): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=(.0 if n=='lampu' else .25)
