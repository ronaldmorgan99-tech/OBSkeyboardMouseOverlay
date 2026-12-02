"""Windows-only mouse input, gated to the foreground CS2 executable."""
import ctypes as c
from ctypes import wintypes as w
from pathlib import PureWindowsPath

def run(on_move, on_buttons, on_wheel, on_blur, ready):
    u, k = c.WinDLL("user32", use_last_error=True), c.WinDLL("kernel32", use_last_error=True)
    PTR = c.c_size_t
    S_PTR = c.c_ssize_t
    PROC = c.WINFUNCTYPE(S_PTR, w.HWND, w.UINT, PTR, S_PTR)
    class WClass(c.Structure):
        _fields_ = [("style",w.UINT),("proc",PROC),("cls",c.c_int),("extra",c.c_int),
                    ("instance",w.HINSTANCE),("icon",w.HANDLE),("cursor",w.HANDLE),
                    ("brush",w.HANDLE),("menu",w.LPCWSTR),("name",w.LPCWSTR)]
    class Device(c.Structure):
        _fields_ = [("page",w.USHORT),("usage",w.USHORT),("flags",w.DWORD),("target",w.HWND)]
    class Header(c.Structure):
        _fields_ = [("kind",w.DWORD),("size",w.DWORD),("device",w.HANDLE),("param",PTR)]
    class Mouse(c.Structure):
        _fields_ = [("flags",w.USHORT),("buttons",w.ULONG),("rawButtons",w.ULONG),
                    ("dx",w.LONG),("dy",w.LONG),("extra",w.ULONG)]
    class Input(c.Structure):
        _fields_ = [("header",Header),("mouse",Mouse)]

    def api(lib, name, result, *args):
        f=getattr(lib,name)
        f.restype=result
        f.argtypes=args
        return f

    module=api(k,"GetModuleHandleW",w.HINSTANCE,w.LPCWSTR)
    foreground=api(u,"GetForegroundWindow",w.HWND)
    pid_for=api(u,"GetWindowThreadProcessId",w.DWORD,w.HWND,c.POINTER(w.DWORD))
    open_process=api(k,"OpenProcess",w.HANDLE,w.DWORD,w.BOOL,w.DWORD)
    image_name=api(k,"QueryFullProcessImageNameW",w.BOOL,w.HANDLE,w.DWORD,w.LPWSTR,c.POINTER(w.DWORD))
    close_handle=api(k,"CloseHandle",w.BOOL,w.HANDLE)
    default_proc=api(u,"DefWindowProcW",S_PTR,w.HWND,w.UINT,PTR,S_PTR)
    read=api(u,"GetRawInputData",w.UINT,w.HANDLE,w.UINT,c.c_void_p,c.POINTER(w.UINT),w.UINT)
    register=api(u,"RegisterClassW",w.ATOM,c.POINTER(WClass))
    create=api(u,"CreateWindowExW",w.HWND,w.DWORD,w.LPCWSTR,w.LPCWSTR,w.DWORD,c.c_int,c.c_int,c.c_int,c.c_int,w.HWND,w.HMENU,w.HINSTANCE,c.c_void_p)
    devices=api(u,"RegisterRawInputDevices",w.BOOL,c.POINTER(Device),w.UINT,w.UINT)
    timer=api(u,"SetTimer",PTR,w.HWND,PTR,w.UINT,c.c_void_p)
    get_msg=api(u,"GetMessageW",w.BOOL,c.POINTER(w.MSG),w.HWND,w.UINT,w.UINT)
    dispatch=api(u,"DispatchMessageW",S_PTR,c.POINTER(w.MSG))

    previous_window=None
    active=False
    buttons=set()
    raw=Input()
    def focused():
        nonlocal previous_window,active
        window=foreground()
        if window==previous_window:
            return active
        previous_window=window
        old=active
        active=False
        pid=w.DWORD()
        if window and pid_for(window,c.byref(pid)):
            handle=open_process(0x1000,False,pid.value)  # query path only, never read memory
            if handle:
                try:
                    path=c.create_unicode_buffer(32768)
                    size=w.DWORD(len(path))
                    if image_name(handle,0,path,c.byref(size)):
                        active=PureWindowsPath(path.value).name.lower()=="cs2.exe"
                finally:
                    close_handle(handle)
        if old and not active:
            buttons.clear()
            on_blur()
        return active

    @PROC
    def callback(hwnd,msg,wp,lp):
        if msg==0x113:  # WM_TIMER: clear held buttons when focus leaves
            focused()
        if msg==0xff and focused():  # WM_INPUT
            length=w.UINT(c.sizeof(raw))
            n=read(lp,0x10000003,c.byref(raw),c.byref(length),c.sizeof(Header))
            if n==c.sizeof(raw) and raw.header.kind==0:
                m=raw.mouse
                flags=m.buttons & 0xffff
                before=set(buttons) if flags else None
                for button,down,up in ((0,1,2),(2,4,8),(1,16,32),(3,64,128),(4,256,512)):
                    if flags & down: buttons.add(button)
                    if flags & up: buttons.discard(button)
                if before is not None and buttons!=before: on_buttons(sorted(buttons))
                if flags & 0x400:
                    wheel=c.c_short(m.buttons>>16).value
                    if wheel: on_wheel("up" if wheel>0 else "down")
                if not (m.flags & 1) and (m.dx or m.dy): on_move(m.dx,m.dy,0 in buttons)
        return default_proc(hwnd,msg,wp,lp)

    instance=module(None)
    name="CS2OverlayMouseCompanion"
    wc=WClass(0,callback,0,0,instance,None,None,None,None,name)
    if not register(c.byref(wc)): raise c.WinError(c.get_last_error())
    hwnd=create(0,name,name,0,0,0,0,0,w.HWND(-3),None,instance,None)
    if not hwnd: raise c.WinError(c.get_last_error())
    device=Device(1,2,0x100,hwnd)  # mouse only; no keyboard hook
    if not devices(c.byref(device),1,c.sizeof(device)): raise c.WinError(c.get_last_error())
    if not timer(hwnd,1,60,None): raise c.WinError(c.get_last_error())
    ready()
    msg=w.MSG()
    while True:
        result=get_msg(c.byref(msg),None,0,0)
        if result==-1: raise c.WinError(c.get_last_error())
        if result==0: return
        dispatch(c.byref(msg))
