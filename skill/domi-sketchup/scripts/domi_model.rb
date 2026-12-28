# encoding: UTF-8
# Dựng mô hình điện mặt trời Domi Solar trong SketchUp từ dữ liệu JSON.
# Đơn vị trong dữ liệu là mét. Trục: x dọc nóc mái, y vào trong nhà, z lên cao.
# Mọi đối tượng mang mã, tên và khối lượng trong bộ thuộc tính DOMI, nên đếm lại được khối lượng từ mô hình.
require 'sketchup.rb'
require 'json'

module Domi
  DICT = 'DOMI'.freeze
  GOC = 'DOMI Solar'.freeze
  extend self

  def pt(a)
    Geom::Point3d.new(a[0].to_f.m, a[1].to_f.m, a[2].to_f.m)
  end

  # Dựng cả mô hình. Chạy lại thì thay mô hình cũ, còn góc nhìn đã có được giữ nguyên để LayOut không mất liên kết.
  def dung(d, thu_muc = nil)
    @d = d
    @dir = thu_muc
    @model = Sketchup.active_model
    @defs = {}
    @tags = {}
    @model.start_operation('Dựng mô hình Domi Solar', true)
    begin
      cu = @model.entities.grep(Sketchup::Group).select { |g| g.get_attribute(DICT, 'goc') }
      @model.entities.erase_entities(cu) unless cu.empty?
      d['tag'].each { |k, ten, _mau| @tags[k] = @model.layers.add(ten) }
      @goc = @model.entities.add_group
      @goc.name = GOC
      @goc.set_attribute(DICT, 'goc', true)
      @nhom = {}
      d['doi_tuong'].each { |o| ve(o) }
      ban_do(d['ban_do']) if d['ban_do']
      @model.set_attribute(DICT, 'khoi_luong', JSON.generate(d['khoi_luong'] || []))
      @model.set_attribute(DICT, 'cong_trinh', JSON.generate(d['cong_trinh'] || {}))
      @model.set_attribute(DICT, 'do_goc', JSON.generate(do_luong))
      @model.commit_operation
    rescue StandardError => e
      @model.abort_operation
      UI.messagebox("Chưa dựng được mô hình: #{e.message}")
      raise
    end
    goc_nhin(d['goc_nhin'] || [])
    menu
    n = @model.definitions.length
    puts "Đã dựng xong: #{d['doi_tuong'].length} đối tượng, #{n} component. Xuất khối lượng: menu Extensions, Domi Solar."
    true
  end

  # Nhóm cha theo tag, để tắt mở và chọn cả loại một lần.
  def nhom(tag)
    @nhom[tag] ||= begin
      g = @goc.entities.add_group
      g.name = @tags[tag] ? @tags[tag].name : tag
      g.layer = @tags[tag] if @tags[tag]
      g
    end
  end

  def mau(hex)
    return nil unless hex
    ten = "Domi #{hex}"
    m = @model.materials[ten]
    return m if m
    m = @model.materials.add(ten)
    m.color = Sketchup::Color.new(hex[1, 2].to_i(16), hex[3, 2].to_i(16), hex[5, 2].to_i(16))
    m
  end

  def ghi(e, o)
    e.name = o['ten'] if o['ten']
    { 'ma' => o['ma'], 'ten' => o['ten'], 'quy_cach' => o['quy_cach'], 'id' => o['id'], 'chuoi' => o['chuoi'], 'zone' => o['zone'], 'do' => o['do'], 'luong' => o['luong'], 'dvt' => o['dvt'] }.each do |k, v|
      e.set_attribute(DICT, k, v) unless v.nil?
    end
    e
  end

  # Component có tên cố định, nên thay thư viện component Domi vào là thay hết.
  def dinh_nghia(ten)
    return @defs[ten] if @defs[ten]
    df = @model.definitions.add(ten)
    yield df.entities
    @defs[ten] = df
  end

  def khoi(ents, x, y, z, w, d, h, m)
    f = ents.add_face([[x, y], [x + w, y], [x + w, y + d], [x, y + d]].map { |a, b| pt([a, b, z]) })
    f.reverse! if f.normal.z < 0
    f.pushpull(h.to_f.m)
    ents.grep(Sketchup::Face).each { |q| q.material ||= m } if m
  end

  def truc(o, x, y, z)
    v = [x, y, z].map { |a| Geom::Vector3d.new(*a).normalize }
    Geom::Transformation.axes(pt(o), *v)
  end

  def ve(o)
    case o['loai']
    when 'hop' then hop(o)
    when 'tam' then tam(o)
    when 'thanh' then thanh(o)
    when 'ong' then ong(o)
    when 'mat' then mat(o)
    when 'net' then net(o)
    end
  end

  # Thiết bị treo tường: gốc ở giữa cạnh dưới, lưng sát tường, mặt trước quay ra ngoài.
  def hop(o)
    w, h, d = o['cao_rong']
    ten = o['component']
    df = dinh_nghia(ten) do |en|
      m = mau(o['mau'])
      khoi(en, -w / 2.0, -d, 0, w, d, h, m)
      next if o['canh'] == false
      g = en.add_group
      khoi(g.entities, -w * 0.45, -d - 0.012, h * 0.04, w * 0.9, 0.01, h * 0.92, mau(o['mau_canh'] || o['mau']))
    end
    r = o['xoay'].to_f * Math::PI / 180
    tr = truc(o['tai'], [Math.cos(r), Math.sin(r), 0], [-Math.sin(r), Math.cos(r), 0], [0, 0, 1])
    e = nhom(o['tag']).entities.add_instance(df, tr)
    e.layer = @tags[o['tag']] if @tags[o['tag']]
    ghi(e, o)
  end

  # Tấm pin: o gốc, x và y là hai cạnh, dài rộng thật.
  def tam(o)
    a, b, t = o['cao_rong']
    df = dinh_nghia(o['component']) do |en|
      khoi(en, 0, 0, 0, a, b, t, mau('#c9d0d6'))
      g = en.add_group
      khoi(g.entities, 0.02, 0.02, t, a - 0.04, b - 0.04, 0.002, mau(o['mau']))
    end
    x = Geom::Vector3d.new(*o['x'])
    y = Geom::Vector3d.new(*o['y'])
    z = x.cross(y)
    e = nhom(o['tag']).entities.add_instance(df, truc(o['tai'], o['x'], o['y'], z.to_a))
    e.layer = @tags[o['tag']] if @tags[o['tag']]
    ghi(e, o)
  end

  # Thanh thẳng: rail, chân đỡ, thép hộp, máng cáp. Cùng tiết diện và chiều dài thì dùng chung component.
  def thanh(o)
    a = o['tu']
    b = o['den']
    w, h = o['tiet_dien']
    v = [0, 1, 2].map { |i| b[i].to_f - a[i].to_f }
    len = Math.sqrt(v.inject(0) { |s, q| s + q * q })
    return if len < 0.005
    df = dinh_nghia("#{o['component']} #{(len * 1000).round} mm") { |en| khoi(en, 0, -w / 2.0, -h / 2.0, len, w, h, mau(o['mau'])) }
    x = Geom::Vector3d.new(*v).normalize
    up = Geom::Vector3d.new(*(o['len'] || [0, 0, 1]))
    y = up.cross(x)
    y = Geom::Vector3d.new(0, 1, 0) if y.length.to_f < 1e-6
    y = y.normalize
    z = x.cross(y)
    e = nhom(o['tag']).entities.add_instance(df, truc(a, x.to_a, y.to_a, z.to_a))
    e.layer = @tags[o['tag']] if @tags[o['tag']]
    ghi(e, o)
  end

  # Tuyến dây: một nhóm mang chiều dài và số sợi, bên trong là các đoạn trụ nối theo điểm.
  def ong(o)
    g = nhom(o['tag']).entities.add_group
    g.layer = @tags[o['tag']] if @tags[o['tag']]
    o['tuyen'].each do |t|
      r = t['r'].to_f
      m = mau(t['mau'])
      df = dinh_nghia("Domi Đoạn dây #{(r * 2000).round(1)} mm") do |en|
        c = en.add_circle(pt([0, 0, 0]), Geom::Vector3d.new(1, 0, 0), r.m, 8)
        f = en.add_face(c)
        f.reverse! if f.normal.x < 0
        f.pushpull(1.0.m)
        en.grep(Sketchup::Edge).each { |e| e.soft = e.smooth = true if (e.line[1].x.abs) > 0.99 }
      end
      t['p'].each_cons(2) do |a, b|
        v = [0, 1, 2].map { |i| b[i].to_f - a[i].to_f }
        len = Math.sqrt(v.inject(0) { |s, q| s + q * q })
        next if len < 0.003
        x = Geom::Vector3d.new(*v).normalize
        up = x.z.abs > 0.95 ? Geom::Vector3d.new(0, 1, 0) : Geom::Vector3d.new(0, 0, 1)
        y = up.cross(x).normalize
        z = x.cross(y)
        a2 = [0, 1, 2].map { |i| a[i] - v[i] / len * r * 0.4 }
        tr = truc(a2, x.to_a, y.to_a, z.to_a) * Geom::Transformation.scaling(ORIGIN, len + r * 0.8, 1, 1)
        g.entities.add_instance(df, tr).material = m
      end
    end
    ghi(g, o)
  end

  # Mặt phẳng: tường, mái, sàn, vật cản.
  def mat(o)
    g = nhom(o['tag']).entities.add_group
    g.layer = @tags[o['tag']] if @tags[o['tag']]
    o['mat'].each do |p|
      f = g.entities.add_face(p.map { |q| pt(q) })
      next unless f
      f.material = f.back_material = mau(o['mau'])
    end
    ghi(g, o)
  end

  def net(o)
    g = nhom(o['tag']).entities.add_group
    g.layer = @tags[o['tag']] if @tags[o['tag']]
    o['duong'].each { |p| g.entities.add_edges(p.map { |q| pt(q) }) }
    ghi(g, o)
  end

  # Ảnh vệ tinh đúng tỷ lệ, đặt đúng vị trí so với nhà. File ảnh nằm cùng thư mục với file .rb.
  def ban_do(b)
    f = @dir && File.join(@dir, b['file'])
    return puts('Không thấy file ảnh bản đồ cạnh file .rb nên bỏ qua ảnh nền.') unless f && File.exist?(f)
    q = b['goc']
    vx = [q[1][0] - q[0][0], q[1][1] - q[0][1]]
    vy = [q[3][0] - q[0][0], q[3][1] - q[0][1]]
    w = Math.hypot(*vx)
    h = Math.hypot(*vy)
    g = nhom('nen')
    im = g.entities.add_image(f, ORIGIN, w.m, h.m)
    im.transform!(truc([q[0][0], q[0][1], -0.13], [vx[0], vx[1], 0], [vy[0], vy[1], 0], [0, 0, 1])) if im
    g.locked = true if b['khoa']
  end

  # Góc nhìn thành scene cho LayOut. Scene đã có thì giữ camera, chỉ thêm scene mới.
  def goc_nhin(ds)
    v = @model.active_view
    ds.each do |s|
      next if @model.pages[s['ten']]
      cam = Sketchup::Camera.new(pt(s['mat']), pt(s['nhin']), Geom::Vector3d.new(*(s['len'] || [0, 0, 1])))
      if s['song_song']
        cam.perspective = false
        cam.height = s['cao'].to_f.m
      else
        cam.perspective = true
        cam.fov = 35.0
      end
      v.camera = cam
      p = @model.pages.add(s['ten'])
      @tags.each { |k, t| p.set_visibility(t, !(s['an'] || []).include?(k)) }
    end
    dau = ds.first && @model.pages[ds.first['ten']]
    @model.pages.selected_page = dau if dau
  end

  # ----- Khối lượng đếm từ mô hình đang mở -----
  def do_luong(ents = Sketchup.active_model.entities, tong = Hash.new(0.0))
    ents.each do |e|
      next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance)
      k = e.get_attribute(DICT, 'do')
      tong[k] += e.get_attribute(DICT, 'luong').to_f if k
      do_luong(e.is_a?(Sketchup::Group) ? e.entities : e.definition.entities, tong) unless k
    end
    tong
  end

  # Dòng nào đo theo mô hình thì nhân theo tỷ lệ đo được. Dòng còn lại giữ như bản thiết kế.
  def bang
    m = Sketchup.active_model
    goc = JSON.parse(m.get_attribute(DICT, 'do_goc', '{}'))
    nay = do_luong
    JSON.parse(m.get_attribute(DICT, 'khoi_luong', '[]')).map do |r|
      k = r['theo']
      kl = r['kl'].to_f
      kl = kl * nay[k] / goc[k] if k && goc[k].to_f > 0
      kl = (r['le'] ? kl.round(2) : (kl - 1e-6).ceil)
      r.merge('kl_moi' => kl, 'tien' => (kl * r['gia'].to_f).round)
    end
  end

  def so(x)
    x = x.to_f
    (x == x.round ? x.round.to_s : format('%.2f', x)).tr('.', ',')
  end

  def xuat_khoi_luong(file = nil)
    file ||= UI.savepanel('Lưu bảng khối lượng', '', 'khoi-luong-domi.csv')
    return unless file
    ct = JSON.parse(Sketchup.active_model.get_attribute(DICT, 'cong_trinh', '{}'))
    ds = bang
    o = [['Công trình', ct['ten']], ['Công suất, kWp', so(ct['kwp'])], [], ['Hạng mục', 'Mã', 'Đơn vị', 'Khối lượng thiết kế', 'Khối lượng theo mô hình', 'Đơn giá bán', 'Thành tiền']]
    ds.each { |r| o << [r['ten'], r['id'], r['dvt'], so(r['kl']), so(r['kl_moi']), so(r['gia']), so(r['tien'])] }
    o << ['Tổng', '', '', '', '', '', so(ds.inject(0) { |s, r| s + r['tien'] })]
    txt = o.map { |r| r.map { |c| "\"#{c.to_s.gsub('"', '""')}\"" }.join(';') }.join("\r\n")
    File.open(file, 'wb') { |f| f.write("\uFEFF".encode('UTF-8') + txt) }
    puts "Đã lưu #{file}"
    file
  end

  def menu
    return if @co_menu
    m = UI.menu('Plugins').add_submenu('Domi Solar')
    m.add_item('Xuất khối lượng ra Excel (CSV)') { Domi.xuat_khoi_luong }
    @co_menu = true
  end
end
