
"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Info, ShieldCheck, Eye, EyeOff, Mail, KeyRound } from "lucide-react";
import { createUserWithEmailAndPassword, updateProfile, GoogleAuthProvider, signInWithPopup, UserCredential } from "firebase/auth";
import { setDoc, doc, collection, addDoc, serverTimestamp, getDocs, query, where, deleteDoc, getDoc, updateDoc } from "firebase/firestore";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { useAuth, useFirestore } from "@/firebase";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";


const registerSchema = z.object({
    fullName: z.string().min(2, "Full name is required"),
    email: z.string().email("Invalid email address"),
    cnic: z.string().regex(/^\d{5}-\d{7}-\d{1}$/, "Invalid CNIC format (e.g., 12345-1234567-1)"),
    phone: z.string().min(10, "Phone number is required"),
    dob: z.string().refine((val) => !isNaN(Date.parse(val)), {
        message: "Invalid date of birth",
    }),
    address1: z.string().min(5, "Address is required"),
    address2: z.string().optional(),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    agreedToPrinciples: z.boolean().refine((val) => val === true, {
      message: "You must agree to the Shariah principles.",
    }),
  }).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });


type RegisterFormValues = z.infer<typeof registerSchema>;

const GoogleIcon = () => (
  <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48" >
    <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
    <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
    <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z" />
    <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571l6.19,5.238C39.99,35.536,44,28.696,44,20C44,22.659,43.862,21.35,43.611,20.083z" />
  </svg>
);


export default function RegisterPage() {
    const router = useRouter();
    const { toast } = useToast();
    const auth = useAuth();
    const firestore = useFirestore();
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const form = useForm<RegisterFormValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            fullName: "",
            email: "",
            cnic: "",
            phone: "",
            dob: "",
            address1: "",
            address2: "",
            password: "",
            confirmPassword: "",
            agreedToPrinciples: false,
        },
    });

    async function onSubmit(values: RegisterFormValues) {
        if (!auth || !firestore) {
             toast({
                title: "Error",
                description: "Something went wrong. Please try again.",
                variant: "destructive",
            });
            return;
        }
        
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
            const user = userCredential.user;

            await updateProfile(user, {
                displayName: values.fullName,
            });

            const { password, confirmPassword, agreedToPrinciples, ...userDetails } = values;

            const userData = {
                ...userDetails,
                uid: user.uid,
            };
            
            const userDocRef = doc(firestore, "users", user.uid);
            await setDoc(userDocRef, userData);

            toast({
                title: "Registration Successful!",
                description: "Redirecting you to the dashboard...",
            });
            router.push('/dashboard');
        } catch (error: any) {
             toast({
                title: "Registration Failed",
                description: error.message,
                variant: "destructive",
            });
        }
    }
    
 const handleGoogleSignIn = async () => {
    if (!auth || !firestore) return;
    const provider = new GoogleAuthProvider();

    try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        const userDocRef = doc(firestore, "users", user.uid);
        
        const userDoc = await getDoc(userDocRef);

        if (!userDoc.exists()) {
            const newUser = {
                uid: user.uid,
                fullName: user.displayName,
                email: user.email,
                avatar: user.photoURL,
                role: "User",
            };
            await setDoc(userDocRef, newUser);
            toast({
                title: "Account Created!",
                description: "Welcome to Zimmah. Your account has been created.",
            });
        } else {
             const updatedData = {
                fullName: user.displayName,
                avatar: user.photoURL,
            };
            await updateDoc(userDocRef, updatedData);
            toast({
                title: "Login Successful!",
                description: "Welcome back!",
            });
        }
        router.push("/dashboard");

    } catch (error: any) {
        if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
            toast({
                title: "Sign-in cancelled",
                description: "You cancelled the Google Sign-in process.",
                variant: "default"
            });
        } else if (error.name === 'FirebaseError' && error.code.startsWith('auth/')) {
             // This case is for Firestore permission errors, which are now handled by our emitter.
             // We let the emitter system handle it.
        }
        else {
            toast({
                title: "An Unknown Error Occurred",
                description: "Something went wrong during Google Sign-in. Please try again.",
                variant: "destructive",
            });
        }
        console.error("Google Sign-In Error:", error);
    }
};


  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 py-12 px-4">
      <div className="w-full max-w-2xl space-y-6">
        <header className="flex flex-col items-center text-center">
          <h1 className="text-3xl md:text-4xl font-headline font-bold text-primary">
            Create Your Account
          </h1>
          <p className="text-muted-foreground mt-2 font-body">
            Join Zimmah to securely manage your assets according to Shariah.
          </p>
        </header>

        <Card>
            <CardHeader>
                <CardTitle className="font-headline text-primary">Your Details</CardTitle>
                <CardDescription>All fields are required unless stated otherwise.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                  <Button variant="outline" className="w-full" onClick={handleGoogleSignIn}>
                      <GoogleIcon />
                      Sign up with Google
                  </Button>
                  <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t" />
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-background px-2 text-muted-foreground">
                              Or with email
                          </span>
                      </div>
                  </div>
                </div>
                <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 mt-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                            control={form.control}
                            name="fullName"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Full Name</FormLabel>
                                    <FormControl><Input placeholder="e.g., Bilal Khan" {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Email</FormLabel>
                                    <FormControl><Input placeholder="m@example.com" {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                            control={form.control}
                            name="cnic"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>CNIC</FormLabel>
                                    <FormControl><Input placeholder="00000-0000000-0" {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="phone"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Phone Number</FormLabel>
                                    <FormControl><Input placeholder="+92 300 1234567" {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                            control={form.control}
                            name="dob"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Date of Birth</FormLabel>
                                    <FormControl><Input type="date" {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name="address1"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Address</FormLabel>
                                    <FormControl><Input placeholder="123 Main St" {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                            control={form.control}
                            name="password"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Password</FormLabel>
                                    <FormControl>
                                    <div className="relative">
                                        <Input type={showPassword ? "text" : "password"} {...field} />
                                        <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="absolute inset-y-0 right-0 h-full px-3"
                                        onClick={() => setShowPassword(!showPassword)}
                                        >
                                        {showPassword ? <EyeOff /> : <Eye />}
                                        <span className="sr-only">{showPassword ? "Hide password" : "Show password"}</span>
                                        </Button>
                                    </div>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="confirmPassword"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Confirm Password</FormLabel>
                                    <FormControl>
                                    <div className="relative">
                                        <Input type={showConfirmPassword ? "text" : "password"} {...field} />
                                        <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="absolute inset-y-0 right-0 h-full px-3"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        >
                                        {showConfirmPassword ? <EyeOff /> : <Eye />}
                                        <span className="sr-only">{showConfirmPassword ? "Hide password" : "Show password"}</span>
                                        </Button>
                                    </div>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <FormField
                        control={form.control}
                        name="agreedToPrinciples"
                        render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                            <FormControl>
                                <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                                <FormLabel className="flex items-center gap-2">
                                I agree to the Shariah principles and terms of service.
                                <TooltipProvider>
                                    <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Info className="h-4 w-4 text-muted-foreground cursor-pointer" />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p className="max-w-xs">
                                        Our platform operates strictly under Shariah law, ensuring all transactions are ethical and compliant.
                                        </p>
                                    </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                                </FormLabel>
                                <FormMessage />
                            </div>
                            </FormItem>
                        )}
                        />
                    
                    <Button type="submit" className="w-full">
                        <ShieldCheck className="mr-2 h-4 w-4" />
                        Create Account
                    </Button>
                </form>
                </Form>
            </CardContent>
            <CardContent>
                 <div className="mt-4 text-center text-sm">
                  Already have an account?{" "}
                  <Link href="/login" className="underline text-primary">
                    Log in
                  </Link>
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}

    